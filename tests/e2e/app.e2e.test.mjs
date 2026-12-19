import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP_ROOT = path.resolve(__dirname, '../..');
const TEST_PORT = process.env.E2E_PORT || '4105';
const BASE_URL = `http://localhost:${TEST_PORT}`;

async function waitForServer(url, timeoutMs = 25000) {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
        try {
            const res = await fetch(url);
            if (res.ok) return;
        } catch {
            // keep waiting
        }
        await new Promise((r) => setTimeout(r, 300));
    }
    throw new Error(`Timed out waiting for Next.js server at ${url}`);
}

describe('Next.js Portfolio UI E2E (against live Cloudflare Workers API)', () => {
    let serverProcess;

    beforeAll(async () => {
        serverProcess = spawn('npx', ['next', 'start', '-p', TEST_PORT], {
            cwd: APP_ROOT,
            stdio: 'pipe',
        });
        await waitForServer(`${BASE_URL}/`);
    });

    afterAll(() => {
        if (serverProcess && !serverProcess.killed) {
            serverProcess.kill('SIGTERM');
        }
    });

    it('renders the Home, About, and CV pages with profile portrait, cert badges, and links', async () => {
        const home = await fetch(`${BASE_URL}/`);
        expect(home.status).toBe(200);
        const homeHtml = await home.text();
        expect(homeHtml).toContain('Full Stack Web Developer');
        expect(homeHtml).toContain('meta name="color-scheme" content="light dark"');
        expect(homeHtml).toContain('theme-switcher');

        const about = await fetch(`${BASE_URL}/about`);
        expect(about.status).toBe(200);
        const aboutHtml = await about.text();
        expect(aboutHtml).toContain('/images/guha-profile.jpg');
        expect(aboutHtml).toContain('/images/certs/aws-developer-associate.png');
        expect(aboutHtml).toContain('https://www.linkedin.com/in/guhaprasaanthnandagopal/');
        expect(aboutHtml).toContain('mailto:guhan.delta@gmail.com');

        const cv = await fetch(`${BASE_URL}/cv`);
        expect(cv.status).toBe(200);
    });

    it('renders /portfolios and /portfolio/[id] with live Cloudflare D1 data and Prev/Next nav', async () => {
        const listRes = await fetch(`${BASE_URL}/portfolios`);
        expect(listRes.status).toBe(200);
        const listHtml = await listRes.text();
        expect(listHtml).toContain('Portfolio &amp; Career Archive');
        expect(listHtml).toContain('JP Morgan Chase');
        expect(listHtml).toContain('/portfolio/portfolio-19');
        expect(listHtml).not.toContain('portfolio-card-admin');

        const detailRes = await fetch(`${BASE_URL}/portfolio/portfolio-19`);
        expect(detailRes.status).toBe(200);
        const detailHtml = await detailRes.text();
        expect(detailHtml).toContain('TanStack Query');
        expect(detailHtml).toContain('Earlier Role');
        expect(detailHtml).not.toContain('Delete Entry');

        const missingRes = await fetch(`${BASE_URL}/portfolio/nonexistent-id`);
        expect(missingRes.status).toBe(200);
        expect(await missingRes.text()).toContain('Portfolio Entry Not Found');
    });

    it('renders /blog and illustrated /blog/[slug] articles without leaking admin buttons', async () => {
        const blogRes = await fetch(`${BASE_URL}/blog`);
        expect(blogRes.status).toBe(200);
        const blogHtml = await blogRes.text();
        expect(blogHtml).toContain('/blog/accessibility-a11y-by-default');
        expect(blogHtml).not.toContain('Manage Blogs');

        const articleRes = await fetch(`${BASE_URL}/blog/accessibility-a11y-by-default`);
        expect(articleRes.status).toBe(200);
        const articleHtml = await articleRes.text();
        expect(articleHtml).toContain('/images/blog/a11y-curb-cut.jpg');
        expect(articleHtml).toContain('Sign In to Comment');
        expect(articleHtml).not.toContain('Edit post');

        const missingBlogRes = await fetch(`${BASE_URL}/blog/nonexistent-slug`);
        expect(missingBlogRes.status).toBe(200);
        expect(await missingBlogRes.text()).toContain('Post not found');

        const videosRes = await fetch(`${BASE_URL}/videos`);
        expect(videosRes.status).toBe(200);
        const videosHtml = await videosRes.text();
        expect(videosHtml).toContain('Latest upload');
        expect(videosHtml).toContain('More uploads');
        expect(videosHtml).toContain('Watch on YouTube');
    });

    it('serves portrait, certification badge PNGs, and blog illustration JPGs cleanly', async () => {
        const assets = [
            '/images/guha-profile.jpg',
            '/images/certs/aws-developer-associate.png',
            '/images/certs/meta-ui-ux-designer.png',
            '/images/certs/google-ux-design.png',
            '/images/certs/google-ai-professional.png',
            '/images/certs/chef-fluency-basic.png',
            '/images/blog/edge-ssr-kitchen.jpg',
            '/images/blog/wasm-turbo-browser.jpg',
            '/images/blog/local-first-train.jpg',
            '/images/blog/a11y-curb-cut.jpg',
        ];

        for (const asset of assets) {
            const res = await fetch(`${BASE_URL}${asset}`);
            expect(res.status).toBe(200);
            expect(res.headers.get('content-type') || '').toMatch(/^image\//);
        }
    });

    it('gates all Admin CRUD routes behind withAuth without throwing HTTP 500', async () => {
        const protectedRoutes = [
            '/admin',
            '/admin/create-blog',
            '/admin/create-portfolio',
            '/portfolio/portfolio-19/edit',
            '/blogs/blog-07/edit',
            '/owner',
            '/secret',
            '/blogs/dashboard',
            '/blogs/new',
            '/portfolios/new',
            '/portfolioNew',
        ];

        for (const route of protectedRoutes) {
            const res = await fetch(`${BASE_URL}${route}`);
            expect(res.status).toBe(200);
            expect(await res.text()).toContain('Login to view this page');
        }
    });
});

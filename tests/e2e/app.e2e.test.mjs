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

    it('renders the Home, About, and CV pages with theme boot script, navbar links, portrait, and certs', async () => {
        const home = await fetch(`${BASE_URL}/`);
        expect(home.status).toBe(200);
        const homeHtml = await home.text();
        expect(homeHtml).toContain('Full Stack Web Developer');
        expect(homeHtml).toContain('meta name="color-scheme" content="light dark"');
        expect(homeHtml).toContain('portfolio-theme');
        expect(homeHtml).toContain('theme-switcher');
        expect(homeHtml).toContain('href="/videos"');

        // Confirm the SneakyNinja overlay styles are compiled into the served CSS bundle
        const cssMatches = [...homeHtml.matchAll(/href="(\/_next\/static\/chunks\/[^"]+\.css)"/g)];
        expect(cssMatches.length).toBeGreaterThan(0);
        let combinedCss = '';
        for (const match of cssMatches) {
            const cssRes = await fetch(`${BASE_URL}${match[1]}`);
            expect(cssRes.status).toBe(200);
            combinedCss += await cssRes.text();
        }
        expect(combinedCss).toContain('.sneaky-ninja-layer');
        expect(combinedCss).toContain('.sneaky-ninja-dialog');
        expect(combinedCss).toContain('.yt-card-iframe');
        expect(combinedCss).toContain('--theme-status-teal-ink');
        expect(combinedCss).toContain('--theme-status-teal-label');
        const availMatch = combinedCss.match(/\.about-availability\{[^}]+\}/);
        expect(availMatch?.[0] || '').toContain('var(--theme-status-teal-ink)');
        expect(availMatch?.[0] || '').not.toContain('#0f5132');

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

    it('renders /portfolios with custom company hover logos and /portfolio/[id] with Prev/Next nav', async () => {
        const listRes = await fetch(`${BASE_URL}/portfolios`);
        expect(listRes.status).toBe(200);
        const listHtml = await listRes.text();
        expect(listHtml).toContain('Portfolio &amp; Career Archive');
        expect(listHtml).toContain('JP Morgan Chase');
        expect(listHtml).toContain('/portfolio/portfolio-19');
        expect(listHtml).toContain('portfolio-card-bg-logo');
        expect(listHtml).toContain('/images/logos/jpmorganchase.svg');
        expect(listHtml).toContain('/images/logos/essent.png');
        expect(listHtml).toContain('/images/logos/freewire.png');
        expect(listHtml).toContain('/images/logos/express-scripts.png');
        expect(listHtml).toContain('/images/logos/blueshieldca.png');
        expect(listHtml).toContain('/images/logos/n2services.png');
        expect(listHtml).toContain('/images/logos/skcet.png');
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

    it('renders /blog and all 4 illustrated /blog/[slug] articles without leaking admin buttons', async () => {
        const blogRes = await fetch(`${BASE_URL}/blog`);
        expect(blogRes.status).toBe(200);
        const blogHtml = await blogRes.text();
        expect(blogHtml).not.toContain('Manage Blogs');

        const articles = [
            {
                slug: 'server-first-rendering-edge-computing',
                image: '/images/blog/edge-ssr-kitchen.jpg',
            },
            {
                slug: 'desktop-class-web-apps-webassembly',
                image: '/images/blog/wasm-turbo-browser.jpg',
            },
            {
                slug: 'local-first-offline-capable-apps',
                image: '/images/blog/local-first-train.jpg',
            },
            {
                slug: 'accessibility-a11y-by-default',
                image: '/images/blog/a11y-curb-cut.jpg',
            },
        ];

        for (const article of articles) {
            expect(blogHtml).toContain(`/blog/${article.slug}`);
            const articleRes = await fetch(`${BASE_URL}/blog/${article.slug}`);
            expect(articleRes.status).toBe(200);
            const articleHtml = await articleRes.text();
            expect(articleHtml).toContain(article.image);
            expect(articleHtml).toContain('Sign In to Comment');
            expect(articleHtml).not.toContain('Edit post');
        }

        const missingBlogRes = await fetch(`${BASE_URL}/blog/nonexistent-slug`);
        expect(missingBlogRes.status).toBe(200);
        expect(await missingBlogRes.text()).toContain('Post not found');
    });

    it('renders /videos YouTube channel gallery with Latest upload hero card and uploads grid', async () => {
        const videosRes = await fetch(`${BASE_URL}/videos`);
        expect(videosRes.status).toBe(200);
        const videosHtml = await videosRes.text();
        expect(videosHtml).toContain('Latest upload');
        expect(videosHtml).toContain('More uploads');
        expect(videosHtml).toContain('Watch on YouTube');
        expect(videosHtml).toContain('yt-featured-card');
        expect(videosHtml).toContain('https://www.youtube.com/watch?v=');
    });

    it('serves portrait, certification badges, blog illustrations, and all 18 company logos cleanly', async () => {
        const assets = [
            '/images/guha-profile.jpg',
            '/images/certs/aws-developer-associate.png',
            '/images/certs/meta-ui-ux-designer.png',
            '/images/certs/google-ux-design.png',
            '/images/certs/google-ai-professional.png',
            '/images/certs/chef-fluency-basic.png',
            '/images/blog/a11y-curb-cut.jpg',
            '/images/blog/a11y-keyboard-contrast.jpg',
            '/images/blog/edge-ssr-kitchen.jpg',
            '/images/blog/local-first-sync-bridge.jpg',
            '/images/blog/local-first-train.jpg',
            '/images/blog/rsc-edge-network.jpg',
            '/images/blog/wasm-creative-studio.jpg',
            '/images/blog/wasm-turbo-browser.jpg',
            '/images/logos/adroit.svg',
            '/images/logos/att.svg',
            '/images/logos/barclaycard.svg',
            '/images/logos/bateman.svg',
            '/images/logos/blueshieldca.png',
            '/images/logos/cigna.svg',
            '/images/logos/discover.svg',
            '/images/logos/essent.png',
            '/images/logos/express-scripts.png',
            '/images/logos/foresight.svg',
            '/images/logos/freewire.png',
            '/images/logos/jpmorganchase.svg',
            '/images/logos/marshall.svg',
            '/images/logos/n2services.png',
            '/images/logos/skcet.png',
            '/images/logos/stadium-sports.svg',
            '/images/logos/veridic.svg',
            '/images/logos/wellsfargo.svg',
        ];

        for (const asset of assets) {
            const res = await fetch(`${BASE_URL}${asset}`);
            expect(res.status, `Asset ${asset} should return 200`).toBe(200);
            expect(res.headers.get('content-type') || '').toMatch(/^image\//);
        }
    });

    it('emits 307 redirects for legacy admin routes and gates all protected routes behind withAuth', async () => {
        const legacyRedirects = [
            ['/blogs/dashboard', '/admin'],
            ['/blogs/new', '/admin/create-blog'],
            ['/portfolios/new', '/admin/create-portfolio'],
            ['/portfolioNew', '/admin/create-portfolio'],
            ['/portfolio/new', '/admin/create-portfolio'],
        ];

        for (const [source, destination] of legacyRedirects) {
            const redirectRes = await fetch(`${BASE_URL}${source}`, { redirect: 'manual' });
            expect(redirectRes.status, `Redirect ${source} status`).toBe(307);
            expect(redirectRes.headers.get('location')).toBe(destination);
        }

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

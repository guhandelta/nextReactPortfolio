import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const mockAxiosInstance = vi.hoisted(() => ({
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
}));

const mockAxiosCreate = vi.hoisted(() => vi.fn(() => mockAxiosInstance));
const mockCookiesGet = vi.hoisted(() => vi.fn());

vi.mock('axios', () => ({
    default: {
        create: mockAxiosCreate,
    },
}));

vi.mock('js-cookie', () => ({
    default: {
        get: mockCookiesGet,
    },
}));

import * as actions from '../../actions';
const initialCreateCalls = mockAxiosCreate.mock.calls.slice();

describe('actions/index.js', () => {
    const originalApiUrl = process.env.NEXT_PUBLIC_API_URL;

    beforeEach(() => {
        mockAxiosInstance.get.mockReset();
        mockAxiosInstance.post.mockReset();
        mockAxiosInstance.patch.mockReset();
        mockAxiosInstance.delete.mockReset();
        mockCookiesGet.mockReset();
    });

    afterEach(() => {
        if (originalApiUrl === undefined) {
            delete process.env.NEXT_PUBLIC_API_URL;
        } else {
            process.env.NEXT_PUBLIC_API_URL = originalApiUrl;
        }
    });

    it('configures default Cloudflare Workers API origin and enables proxy: false for local origins', async () => {
        expect(initialCreateCalls[0][0]).toEqual({
            baseURL: 'https://portfolio-api.next-hono-redis-quicksearch.workers.dev/api/v1/',
            timeout: 10000,
        });

        vi.resetModules();
        mockAxiosCreate.mockClear();
        process.env.NEXT_PUBLIC_API_URL = 'http://localhost:8787/';
        await import('../../actions');
        expect(mockAxiosCreate).toHaveBeenCalledWith({
            baseURL: 'http://localhost:8787/api/v1/',
            timeout: 10000,
            proxy: false,
        });
    });

    it('handles all portfolio CRUD endpoints and query params', async () => {
        mockAxiosInstance.get.mockResolvedValue({ data: [{ id: 'p-1' }] });
        mockAxiosInstance.post.mockResolvedValue({ data: { id: 'p-2' } });
        mockAxiosInstance.patch.mockResolvedValue({ data: { id: 'p-2', title: 'Updated' } });
        mockAxiosInstance.delete.mockResolvedValue({ data: { deleted: true } });

        await expect(actions.getPortfolios()).resolves.toEqual([{ id: 'p-1' }]);
        expect(mockAxiosInstance.get).toHaveBeenLastCalledWith('portfolios', { params: undefined });

        await expect(actions.getPortfolios('React')).resolves.toEqual([{ id: 'p-1' }]);
        expect(mockAxiosInstance.get).toHaveBeenLastCalledWith('portfolios', {
            params: { tech: 'React' },
        });

        await expect(actions.getPortfolioById('p/1')).resolves.toEqual([{ id: 'p-1' }]);
        expect(mockAxiosInstance.get).toHaveBeenLastCalledWith('portfolios/p%2F1');

        mockCookiesGet.mockImplementation((key) => (key === 'access_token' ? 'at-123' : undefined));
        await expect(actions.createPortfolio({ title: 'Eng' })).resolves.toEqual({ id: 'p-2' });
        expect(mockAxiosInstance.post).toHaveBeenLastCalledWith(
            'portfolios',
            { title: 'Eng' },
            { headers: { Authorization: 'Bearer at-123' } }
        );

        mockCookiesGet.mockImplementation((key) => (key === 'jwt' ? 'jwt-456' : undefined));
        await expect(actions.updatePortfolio('p-2', { title: 'Updated' })).resolves.toEqual({
            id: 'p-2',
            title: 'Updated',
        });
        expect(mockAxiosInstance.patch).toHaveBeenLastCalledWith(
            'portfolios/p-2',
            { title: 'Updated' },
            { headers: { Authorization: 'Bearer jwt-456' } }
        );

        mockCookiesGet.mockReturnValue(undefined);
        await expect(actions.deletePortfolio('p-2')).resolves.toEqual({ deleted: true });
        expect(mockAxiosInstance.delete).toHaveBeenLastCalledWith('portfolios/p-2', undefined);
    });

    it('handles blog CRUD, server cookie headers, comments, and image uploads', async () => {
        mockAxiosInstance.get.mockResolvedValue({ data: [] });
        mockAxiosInstance.post.mockResolvedValue({ data: { ok: true } });
        mockAxiosInstance.patch.mockResolvedValue({ data: { status: 'deleted' } });
        mockAxiosInstance.delete.mockResolvedValue({ data: { deleted: true } });

        await actions.getBlogs();
        expect(mockAxiosInstance.get).toHaveBeenLastCalledWith('blogs', { params: undefined });

        await actions.getBlogs('Next.js');
        expect(mockAxiosInstance.get).toHaveBeenLastCalledWith('blogs', {
            params: { tag: 'Next.js' },
        });

        await actions.getBlogBySlug('a/b');
        expect(mockAxiosInstance.get).toHaveBeenLastCalledWith('blogs/s/a%2Fb');

        await actions.getUserBlogs({ headers: { cookie: 'access_token=srv-at; jwt=srv-jwt' } });
        expect(mockAxiosInstance.get).toHaveBeenLastCalledWith('blogs/me', {
            headers: { Authorization: 'Bearer srv-at' },
        });

        await actions.getUserBlogs({ headers: { cookie: 'jwt=srv-jwt-only' } });
        expect(mockAxiosInstance.get).toHaveBeenLastCalledWith('blogs/me', {
            headers: { Authorization: 'Bearer srv-jwt-only' },
        });

        await actions.getSecretData({ headers: {} });
        expect(mockAxiosInstance.get).toHaveBeenLastCalledWith('blogs/me', undefined);

        mockCookiesGet.mockImplementation((key) => (key === 'access_token' ? 'tok-1' : undefined));
        await actions.createBlog({ title: 'T', subTitle: 'S', content: 'C' });
        expect(mockAxiosInstance.post).toHaveBeenLastCalledWith(
            'blogs',
            { title: 'T', subTitle: 'S', content: 'C' },
            { headers: { Authorization: 'Bearer tok-1' } }
        );

        await actions.deleteBlog('b-1');
        expect(mockAxiosInstance.patch).toHaveBeenLastCalledWith(
            'blogs/b-1',
            { status: 'deleted' },
            { headers: { Authorization: 'Bearer tok-1' } }
        );

        await actions.getBlogComments('slug-1');
        expect(mockAxiosInstance.get).toHaveBeenLastCalledWith('blogs/s/slug-1/comments');

        await actions.createBlogComment('slug-1', { content: 'Nice post' });
        expect(mockAxiosInstance.post).toHaveBeenLastCalledWith(
            'blogs/s/slug-1/comments',
            { content: 'Nice post' },
            { headers: { Authorization: 'Bearer tok-1' } }
        );

        await actions.deleteBlogComment('c-1');
        expect(mockAxiosInstance.delete).toHaveBeenLastCalledWith('blogs/comments/c-1', {
            headers: { Authorization: 'Bearer tok-1' },
        });

        const file = new Blob(['img'], { type: 'image/png' });
        await actions.uploadBlogImage(file);
        expect(mockAxiosInstance.post).toHaveBeenLastCalledWith(
            'uploads',
            expect.any(FormData),
            { headers: { Authorization: 'Bearer tok-1' }, timeout: 30000 }
        );

        mockCookiesGet.mockReturnValue(undefined);
        await actions.uploadBlogImage(file);
        expect(mockAxiosInstance.post).toHaveBeenLastCalledWith(
            'uploads',
            expect.any(FormData),
            { timeout: 30000 }
        );
    });

    it('handles profile, playground, videos, AI, and admin stats endpoints', async () => {
        mockAxiosInstance.get.mockResolvedValue({ data: { ok: true } });
        mockAxiosInstance.post.mockResolvedValue({ data: { ok: true } });

        await actions.getProfile();
        expect(mockAxiosInstance.get).toHaveBeenLastCalledWith('profile');

        await actions.getProfileNow();
        expect(mockAxiosInstance.get).toHaveBeenLastCalledWith('profile/now');

        await actions.getPlaygroundDemos({ track: 'ui' });
        expect(mockAxiosInstance.get).toHaveBeenLastCalledWith('playground', {
            params: { track: 'ui' },
        });

        await actions.getPlaygroundDemoBySlug('demo-1');
        expect(mockAxiosInstance.get).toHaveBeenLastCalledWith('playground/demo-1');

        await actions.getVideos({ limit: 30 });
        expect(mockAxiosInstance.get).toHaveBeenLastCalledWith('videos', {
            params: { limit: 30 },
        });

        await actions.getFeaturedVideos();
        expect(mockAxiosInstance.get).toHaveBeenLastCalledWith('videos/featured');

        await actions.getAiPrompts();
        expect(mockAxiosInstance.get).toHaveBeenLastCalledWith('ai/prompts');

        await actions.askAi('Who is Guha?');
        expect(mockAxiosInstance.post).toHaveBeenLastCalledWith(
            'ai/ask',
            { question: 'Who is Guha?', stream: false },
            { timeout: 30000 }
        );

        await actions.checkRoleFit({ role: 'FE' });
        expect(mockAxiosInstance.post).toHaveBeenLastCalledWith(
            'ai/role-fit',
            { role: 'FE' },
            { timeout: 30000 }
        );

        await actions.getBlogTldr('slug-1');
        expect(mockAxiosInstance.post).toHaveBeenLastCalledWith(
            'ai/tldr',
            { slug: 'slug-1' },
            { timeout: 30000 }
        );

        await actions.getAdminStats({ headers: { cookie: 'access_token=adm' } });
        expect(mockAxiosInstance.get).toHaveBeenLastCalledWith('analytics/stats', {
            headers: { Authorization: 'Bearer adm' },
        });
    });

    it('filters internal paths and swallows errors in recordPageVisit', async () => {
        expect(await actions.recordPageVisit(null)).toBeNull();
        expect(await actions.recordPageVisit('about')).toBeNull();
        expect(await actions.recordPageVisit('/admin')).toBeNull();
        expect(await actions.recordPageVisit('/admin/create-blog')).toBeNull();
        expect(await actions.recordPageVisit('/callback')).toBeNull();
        expect(await actions.recordPageVisit('/owner')).toBeNull();
        expect(await actions.recordPageVisit('/secret')).toBeNull();
        expect(await actions.recordPageVisit('/blogs/1/edit')).toBeNull();
        expect(await actions.recordPageVisit('/portfolio/1/edit')).toBeNull();
        expect(mockAxiosInstance.post).not.toHaveBeenCalled();

        mockAxiosInstance.post.mockResolvedValueOnce({ data: { ok: true, recorded: true } });
        await expect(actions.recordPageVisit('/videos?tab=1#top')).resolves.toEqual({
            ok: true,
            recorded: true,
        });
        expect(mockAxiosInstance.post).toHaveBeenLastCalledWith('analytics/visit', {
            path: '/videos',
        });

        mockAxiosInstance.post.mockRejectedValueOnce(new Error('offline'));
        await expect(actions.recordPageVisit('/about')).resolves.toBeNull();
    });

    it('normalizes every error shape in rejectPromise', async () => {
        mockAxiosInstance.get.mockRejectedValueOnce({
            response: { status: 400, data: '  Bad input  ' },
        });
        await expect(actions.getProfile()).rejects.toEqual({
            status: 400,
            message: 'Bad input',
        });

        mockAxiosInstance.get.mockRejectedValueOnce({
            response: { status: 500, data: '   ' },
            message: 'Axios blew up',
        });
        await expect(actions.getProfile()).rejects.toEqual({
            status: 500,
            message: 'Axios blew up',
        });

        mockAxiosInstance.get.mockRejectedValueOnce({
            response: { status: 500, data: '   ' },
            message: '',
        });
        await expect(actions.getProfile()).rejects.toEqual({
            status: 500,
            message: 'Request failed',
        });

        mockAxiosInstance.get.mockRejectedValueOnce({
            response: { status: 403, data: { error: 'Forbidden' } },
        });
        await expect(actions.getProfile()).rejects.toEqual({
            status: 403,
            error: 'Forbidden',
            message: 'Forbidden',
        });

        mockAxiosInstance.get.mockRejectedValueOnce({
            response: {
                status: 422,
                data: {
                    error: {
                        issues: [
                            { path: ['title'], message: 'Required' },
                            { path: [], message: 'Bad' },
                            { message: 'NoPath' },
                        ],
                    },
                },
            },
        });
        await expect(actions.getProfile()).rejects.toMatchObject({
            status: 422,
            message: 'title: Required; field: Bad; field: NoPath',
        });

        mockAxiosInstance.get.mockRejectedValueOnce({
            response: { status: 400, data: { message: 'M' } },
        });
        await expect(actions.getProfile()).rejects.toEqual({ status: 400, message: 'M' });

        mockAxiosInstance.get.mockRejectedValueOnce({
            response: { status: 400, data: { detail: 'D' } },
        });
        await expect(actions.getProfile()).rejects.toEqual({
            status: 400,
            detail: 'D',
            message: 'D',
        });

        mockAxiosInstance.get.mockRejectedValueOnce({
            response: { status: 400, data: { title: 'T' } },
        });
        await expect(actions.getProfile()).rejects.toEqual({
            status: 400,
            title: 'T',
            message: 'T',
        });

        mockAxiosInstance.get.mockRejectedValueOnce({
            response: { status: 502, data: {} },
            message: 'Bad Gateway',
        });
        await expect(actions.getProfile()).rejects.toEqual({
            status: 502,
            message: 'Bad Gateway',
        });

        mockAxiosInstance.get.mockRejectedValueOnce({
            response: { status: 502, data: {} },
            message: '',
        });
        await expect(actions.getProfile()).rejects.toEqual({
            status: 502,
            message: 'Request failed',
        });

        const netErr = new Error('Offline');
        mockAxiosInstance.get.mockRejectedValueOnce(netErr);
        await expect(actions.getProfile()).rejects.toEqual({
            message: 'Offline',
            cause: netErr,
        });

        mockAxiosInstance.get.mockRejectedValueOnce(null);
        await expect(actions.getProfile()).rejects.toEqual({
            message: 'Network error',
            cause: null,
        });
    });
});

import { defineConfig } from 'vitest/config';
import { transformWithOxc } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Next.js Pages Router projects commonly keep JSX inside `.js` files.
 * Vite 8's built-in `vite:oxc` defaults `.js` files to plain JS, so this pre-plugin
 * transforms workspace `.js` files as JSX with source maps preserved for V8 coverage.
 */
function treatProjectJsAsJsx() {
    return {
        name: 'treat-project-js-as-jsx',
        enforce: 'pre',
        async transform(code, id) {
            if (!id.endsWith('.js') || id.includes('/node_modules/')) {
                return null;
            }
            const result = await transformWithOxc(code, id, {
                lang: 'jsx',
                jsx: { runtime: 'automatic' },
                sourcemap: true,
            });
            return { code: result.code, map: result.map };
        },
    };
}

export default defineConfig({
    plugins: [treatProjectJsAsJsx(), react()],
    test: {
        environment: 'jsdom',
        globals: true,
        css: false,
        setupFiles: ['./tests/setup.js'],
        include: ['tests/unit/**/*.test.{js,jsx}'],
        coverage: {
            provider: 'v8',
            reporter: ['text', 'html', 'json-summary'],
            include: [
                'actions/index.js',
                'services/auth0.js',
                'helpers/authUtils.js',
                'helpers/blogUtils.js',
                'helpers/theme.js',
                'helpers/utils.js',
                'components/about/AboutSections.js',
                'components/hoc/withAuth.js',
                'components/shared/ThemeSwitcher.js',
                'components/shared/Header.js',
                'components/shared/SneakyNinja.js',
                'components/videos/VideoGallery.js',
                'components/portfolios/PortfolioCard.js',
                'components/portfolios/PortfolioCreateForm.js',
                'components/blog/BlogComments.js',
                'components/blog/BlogEditorForm.js',
                'components/blog/ImageLightbox.js',
                'pages/_app.js',
                'pages/_document.js',
                'pages/about.js',
                'pages/blog.js',
                'pages/blog/[slug].js',
                'pages/portfolios.js',
                'pages/portfolio/[id].js',
                'pages/admin/index.js',
                'pages/admin/create-blog.js',
                'pages/admin/create-portfolio.js',
                'pages/blogs/[id]/edit.js',
                'pages/portfolio/[id]/edit.js',
                'pages/videos.js',
            ],
            thresholds: {
                statements: 100,
                branches: 100,
                functions: 100,
                lines: 100,
            },
        },
    },
});

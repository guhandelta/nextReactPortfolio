// UPGRADE (Next.js 7 -> 16): Removed deprecated @zeit/next-css and @zeit/next-sass wrappers.
// Next.js has built-in CSS and Sass support natively (powered by the `sass` package).
/** @type {import('next').NextConfig} */
const nextConfig = {
  // UPGRADE (Next.js 16): Enable React Strict Mode to surface legacy lifecycle and hydration issues during development.
  reactStrictMode: true,
  // UPGRADE (Sass 1.x): Silence Dart Sass @import deprecation warnings from legacy SCSS partials while keeping existing styles intact.
  sassOptions: {
    silenceDeprecations: ['legacy-js-api', 'import'],
  },
  async redirects() {
    return [
      { source: '/blogs/dashboard', destination: '/admin', permanent: false },
      { source: '/blogs/new', destination: '/admin/create-blog', permanent: false },
      { source: '/portfolios/new', destination: '/admin/create-portfolio', permanent: false },
      { source: '/portfolioNew', destination: '/admin/create-portfolio', permanent: false },
      { source: '/portfolio/new', destination: '/admin/create-portfolio', permanent: false },
    ];
  },
};

module.exports = nextConfig;

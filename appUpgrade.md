# Next.js Upgrade Guide (`appUpgrade.md`)

This document details the full upgrade of **nextReactPortfolio** from **Next.js `7.0.3` / React `16.9.0`** to the latest stable **Next.js `16.5.1` (Turbopack) / React `19.3.1`**, including every change made, why it was required, and how it was implemented.

---

## 1. Upgrade Summary

| Area | Before | After |
| --- | --- | --- |
| **Next.js** | `^7.0.3` | `^16.5.1` (Turbopack) |
| **React / React DOM** | `^16.9.0` | `^19.3.1` |
| **Node.js Engine** | `16.x` (`.nvmrc`: `16.20.2`) | `>=20.9.0` (`.nvmrc`: `22.18.0`) |
| **CSS / Sass Bundling** | `@zeit/next-css`, `@zeit/next-sass`, `node-sass`, `optimize-css-assets-webpack-plugin` | Native Next.js CSS/Sass support + `sass@^1.108.2` |
| **Dynamic Routing** | `next-routes` (`routes.js` + `pages/portfolio.js`) | Native file-system dynamic routes (`pages/portfolio/[id].js`) |
| **Static Assets** | `/static/images/*`, `/static/fonts/*` | `/public/images/*`, `/public/fonts/*` (served at `/images/*`, `/fonts/*`) |
| **JWT Verification (Client + SSR)** | `jsonwebtoken` + manual `axios` JWKS fetch | `jose@^6.3.0` (`createRemoteJWKSet` + `jwtVerify`) |
| **UI Libraries** | `bootstrap@4.3.1`, `reactstrap@6.5.0`, `react-typed@1.2.0`, `react-datepicker@1.8.0`, `formik@1.5.8` | `bootstrap@5.3.9`, `reactstrap@9.2.3`, `react-typed@2.0.12`, `react-datepicker@9.1.0`, `formik@2.4.9` |

---

## 2. Dependency & Runtime Changes

### Files Changed
- `package.json`
- `.nvmrc`

### What Changed & Why
1. **Upgraded Core Framework & Runtime**:
   - Upgraded `next` to `^16.5.1`, `react` to `^19.3.1`, and `react-dom` to `^19.3.1`.
   - Updated `engines.node` to `>=20.9.0` and `.nvmrc` to `22.18.0`, because Next.js 16 requires Node.js 20.9 or newer.
   - Added a `"dev:next": "next dev -p 4000"` convenience script alongside the custom Express server scripts (`dev`, `build`, `start`).
2. **Replaced Obsolete Next.js 7 Build Plugins**:
   - Removed `@zeit/next-css`, `@zeit/next-sass`, `node-sass`, `optimize-css-assets-webpack-plugin`, and `babel-plugin-transform-define`.
   - Installed `sass@^1.108.2`. Next.js 9.3+ has built-in CSS, Sass, and CSS minification support out of the box, and Next.js 16 compiles via SWC/Turbopack natively.
3. **Removed `next-routes`**:
   - `next-routes` is unmaintained and incompatible with modern Next.js. Next.js natively supports dynamic file-system routes (`[id].js`).
4. **Upgraded UI & Form Libraries for React 19 Compatibility**:
   - `reactstrap@^9.2.3` + `bootstrap@^5.3.9`: `reactstrap@6.5.0` depended on React 16 internals (such as `ReactDOM.findDOMNode`, removed in React 19).
   - `react-typed@^2.0.12`: v1.2.0 was incompatible with React 19.
   - `react-datepicker@^9.1.0`: v1.8.0 was built for React 16 and Moment.js; v9 supports React 19 and native `Date` objects.
   - `formik@^2.4.9`: Upgraded from v1.5.8 for React 19 support.
   - `prop-types@^15.8.1`: Explicitly added because `components/BasePage.js` imports it directly.
   - `axios@^1.22.0`: Upgraded from `0.18.0` for modern Node/browser compatibility and security fixes.
5. **Replaced `jsonwebtoken` with `jose` (`^6.3.0`)**:
   - `services/auth0.js` is imported by both client and server code (`pages/_app.js` and `components/shared/Header.js`). Next.js 11+ (webpack 5 / Turbopack) no longer polyfills Node.js core modules (`crypto`, `stream`, `util`) in client bundles, which breaks `jsonwebtoken` during build. `jose` uses standard Web Crypto APIs and runs natively in both browsers and Node.js.
6. **Removed Unused Legacy React 16 Dependencies**:
   - Removed unreferenced packages that conflicted with React 19 or bloated `node_modules`: `emotion`, `react-emotion`, `slate`, `slate-react`, `slate-html-serializer`, `react-toastify`, `immutable`, `async-lock`, `compression`, `fontfaceobserver`, `slugify`, and `yarn`.

---

## 3. Next.js Configuration

### File Changed
- `next.config.js`

### Why & How
- **Why**: `@zeit/next-css` and `@zeit/next-sass` are incompatible with Next.js 16 and throw build errors. Additionally, Dart Sass 1.108+ emits deprecation warnings for legacy `@import` statements used in `styles/main.scss`.
- **How**: Replaced `withCSS(withSass())` with a standard Next.js 16 configuration object enabling `reactStrictMode: true` and configuring `sassOptions.silenceDeprecations: ['legacy-js-api', 'import']` so existing SCSS partials compile cleanly without breaking styles.

---

## 4. Static Assets Migration (`static/` -> `public/`)

### Files Changed / Moved
- Moved `static/images/*` -> `public/images/*`
- Moved `static/fonts/*` -> `public/fonts/*`
- Removed empty `static/` directory
- Updated `pages/index.js`
- Updated `styles/shared/_fonts.scss`

### Why & How
- **Why**: Next.js deprecated the `/static` directory in v9.1 and no longer serves files from `/static` in modern versions; static assets must reside in `/public` and are served from the root URL `/`.
- **How**:
  - Moved `images/` and `fonts/` into `public/`.
  - Updated image `src` attributes in `pages/index.js` from `/static/images/...` to `/images/...` (and added `alt` attributes).
  - Updated `@font-face` `src` URLs in `styles/shared/_fonts.scss` from `/static/fonts/...` to `/fonts/...`.

---

## 5. Routing & Custom Express Server Migration

### Files Changed / Moved / Removed
- **Deleted**: `routes.js`, `pages/portfolio.js`
- **Created**: `pages/portfolio/[id].js`
- **Updated**: `server/index.js`, `server.js`, `server/config/prod.js`, `pages/portfolioNew.js`, `pages/portfolios.js`

### Why & How
1. **Dynamic Route (`pages/portfolio/[id].js`)**:
   - **Why**: Replaced `next-routes`'s `.add('portfolio', '/portfolio/:id')` rule with Next.js built-in dynamic file-system routing.
   - **How**: Moved `pages/portfolio.js` to `pages/portfolio/[id].js` and adjusted relative import paths from `../` to `../../`. `getInitialProps({ query })` continues to receive `query.id` automatically.
2. **Router & Link Imports**:
   - **Why**: `../routes` no longer exists.
   - **How**:
     - In `pages/portfolioNew.js`, replaced `import { Router } from '../routes'` with `import Router from 'next/router'` and `Router.pushRoute('/portfolios')` with `Router.push('/portfolios')`.
     - In `pages/portfolios.js`, replaced `import { Link } from '../routes'` with `import Link from 'next/link'`.
3. **Express Custom Server (`server/index.js`, `server.js`, `server/config/prod.js`)**:
   - **Why**: `routes.getRequestHandler(app)` belonged to `next-routes`. Also, `server.get('*', ...)` combined with `server.use(handle).listen(...)` duplicated request handling and only matched `GET` on the wildcard route. Furthermore, `server/config/prod.js` was empty, causing `mongoose.connect(undefined)` to throw synchronously in production mode (`npm start`).
   - **How**:
     - Replaced `routes.getRequestHandler(app)` with Next.js's built-in `app.getRequestHandler()`.
     - Replaced `server.get('*', ...)` + `server.use(handle)` with `server.all('*', (req, res) => handle(req, res))` and `server.listen(4000, ...)`.
     - Added a `DB_URI` fallback in `server/config/prod.js` (`process.env.DB_URI || 'mongodb://127.0.0.1:27017/nextreactportfolio'`) and guarded `mongoose.connect` in `server/index.js`.

---

## 6. Pages, Components, and Services Updates

### 6.1 `pages/_app.js`
- **Removed `{ Container }` from `next/app`**: `Container` was deprecated in Next.js 9 and removed in Next.js 10+. `<Component {...pageProps} auth={auth} />` is now rendered directly.
- **Replaced `process.browser`**: Replaced with `typeof window !== 'undefined'`, as `process.browser` was removed in webpack 5 / Turbopack.
- **Moved Global Third-Party CSS Import**: Moved `import 'react-datepicker/dist/react-datepicker.css';` from `components/form/PortDate.js` into `pages/_app.js`, as Next.js 9.3+ requires global CSS from `node_modules` to be imported only in `_app.js`.

### 6.2 `services/auth0.js`
- **Isomorphic JWT Verification with `jose`**: Replaced `jsonwebtoken` + manual `axios` JWKS certificate assembly with `createRemoteJWKSet` and `jwtVerify` from `jose`, eliminating Node.js core module build failures in browser bundles.
- **SSR-Safe `auth0.WebAuth` Initialization**: Guarded `new auth0.WebAuth(...)` with `typeof window !== 'undefined'` so server-side rendering never touches browser-only globals.

### 6.3 `components/shared/Header.js`
- **Next.js 13+ `<Link>` API**: Removed the nested `<a className="nav-link port-navbar-link">` child inside `<Link href={route}>` and placed `className` directly on `<Link>`, because Next.js 13+ throws an error when an `<a>` tag is nested inside `<Link>`.
- **Bootstrap 5 Utility Class**: Updated `<Nav className="ml-auto">` to `<Nav className="ms-auto">` so navigation links stay right-aligned with `bootstrap@5.3.9`.

### 6.4 `pages/index.js`
- **`react-typed` v2 API**: Updated `import Typed from 'react-typed'` to `import { ReactTyped } from 'react-typed'` and `<Typed ... />` to `<ReactTyped ... />`.
- **Static Image Paths**: Updated `/static/images/...` to `/images/...`.

### 6.5 `components/form/PortDate.js` & `components/portfolios/PortfolioCreateForm.js`
- **Removed Component-Level Global CSS Import**: Removed `'react-datepicker/dist/react-datepicker.css'` from `PortDate.js` (moved to `pages/_app.js`).
- **Native `Date` Objects for `react-datepicker` v9**: Replaced `Moment()` with `new Date()` for `dateValue` and `maxDate` in `PortDate.js`.
- **Date Validation Compatibility**: Updated `endDate.isBefore(startDate)` in `PortfolioCreateForm.js` to `moment(endDate).isBefore(moment(startDate))` so validation works cleanly with native `Date` values returned by `react-datepicker` v9.

### 6.6 `components/BasePage.js`
- **Invalid JSX Attribute**: Fixed `<h1 class="page-header-title">` to `<h1 className="page-header-title">`.
- **Default `className` & PropTypes**: Defaulted `className = ''` in destructuring and made `PropTypes.string` optional to avoid `base-page undefined` classes and React 19 `defaultProps` deprecation warnings.

### 6.7 `pages/secret.js`
- **Fixed Syntax Error**: Removed a malformed duplicate `if(secretData && secretData.length > 0)` block inside the JSX `return(...)` of `displaySecretData()` that caused Next.js 16's SWC parser to fail.
- **Graceful SSR Error Handling**: Wrapped `getSecretData(req)` in `getInitialProps` with `try/catch` so unauthenticated SSR requests render the `withAuth` fallback view instead of throwing HTTP 500.

### 6.8 `helpers/utils.js`
- **SSR Cookie Safety**: Added a guard for missing `req.headers.cookie` and fixed cookie key matching from `` `${cookieKey} = ` `` to `` `${cookieKey}=` ``.

---

## 7. Verification Performed

1. **Production Build (`npm run build`)**:
   - Ran `next build` with Next.js `16.5.1` (Turbopack).
   - Compiled cleanly in ~480ms with zero build errors across all 12 routes (`/`, `/_app`, `/404`, `/about`, `/blog`, `/callback`, `/cv`, `/owner`, `/portfolio/[id]`, `/portfolioNew`, `/portfolios`, `/secret`).
2. **Production Server & Route Smoke Test (`npm start`)**:
   - Started the custom Express + Next.js server on `http://localhost:4000`.
   - Verified `HTTP 200` responses on all application routes (`/`, `/about`, `/blog`, `/callback`, `/cv`, `/owner`, `/portfolio/1`, `/portfolioNew`, `/portfolios`, `/secret`) and migrated static assets (`/images/background-index.png`, `/images/section-1.png`, `/fonts/Montserrat-Bold.ttf`).

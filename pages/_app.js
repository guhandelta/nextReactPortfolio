// Next.js uses the App component to initialize pages. You can override it and control the page initialization. 
// -Which allows you to do amazing things like:

// Persisting layout between page changes
// Keeping state when navigating pages
// Custom error handling using componentDidCatch
// Inject additional data into pages (for example by processing GraphQL queries)

// This component is the wrapper component for all the pages

import React from 'react';
// UPGRADE (Next.js 7 -> 16): Removed `{ Container }` import from `next/app` (deprecated in Next.js 9 and removed in Next.js 10+).
import App from 'next/app';
import Router from 'next/router';
import auth0 from '../services/auth0';
import { recordPageVisit } from '../actions';
import SneakyNinja from '../components/shared/SneakyNinja';

// Styling
import 'bootstrap/dist/css/bootstrap.min.css';
// UPGRADE (Next.js 7 -> 16): Moved global third-party CSS from `components/form/PortDate.js` into `_app.js`.
// Next.js 9.3+ requires all global CSS imports from `node_modules` to live exclusively in `pages/_app.js`.
import 'react-datepicker/dist/react-datepicker.css';
import '../styles/main.scss';

export default class MyApp extends App{
    static async getInitialProps({Component, router, ctx}){
        // getInitialProps is a best choice to check if the user is authenticated or not, as it runs on both the client and server,-
        //- for every pages in the application
        // UPGRADE (Next.js 7 -> 16): Replaced deprecated `process.browser` (removed in modern Next.js/webpack 5/Turbopack)
        // with standard `typeof window !== 'undefined'` environment check.
        const user = typeof window !== 'undefined' ? await auth0.clientAuth() : await auth0.serverAuth(ctx.req);
        // Check the enviroment where getInitialProps() is currently executed and call the appropriate Authenticaiton fn() 

        const pageProps = Component.getInitialProps ? await Component.getInitialProps(ctx) : {}; // Get the parameters for the page here

        const auth = { user, isAuthenticated: !!user }; // Retrieve isAuthenticated value

        return { pageProps, auth }; // Pass the page params as props
    }

    handleRouteChange = (url) => {
        recordPageVisit(url);
    };

    componentDidMount() {
        recordPageVisit(window.location.pathname);
        Router.events.on('routeChangeComplete', this.handleRouteChange);
    }

    componentWillUnmount() {
        Router.events.off('routeChangeComplete', this.handleRouteChange);
    }

    render(){
        const { Component, pageProps, auth } = this.props; // Passing isAuthernticated as props to all the components => pages

        // UPGRADE (Next.js 7 -> 16): Removed deprecated `<Container>` wrapper and render `<Component>` directly.
        return(
            <>
                <Component {...pageProps} auth={auth} />
                <SneakyNinja />
            </>
        )
    }
}
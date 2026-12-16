import React from 'react';
import BaseLayout from '../layouts/BaseLayout';
import BasePage from '../BasePage';
import { hasUserRole } from '../../helpers/authUtils';

/**
 * Higher-Order Component that gates a Next.js page behind Auth0 authentication
 * and an optional namespaced role check (e.g. `withAuth('admin')(Page)`).
 *
 * - Forwards `getInitialProps` from the wrapped page so SSR data loading still runs;
 *   wrapped pages should catch 401/403 API errors so unauthenticated requests render
 *   the login fallback with HTTP 200 instead of throwing HTTP 500.
 *
 * @param {string} [role] - Optional Auth0 role required to view the page (omit for any signed-in user).
 */
export default (role) => (Component) =>
    class withAuth extends React.Component {
        static async getInitialProps(args) {
            const pageProps =
                Component.getInitialProps && (await Component.getInitialProps(args));
            return { ...pageProps };
        }

        renderProtectedPage() {
            const { isAuthenticated, user } = this.props.auth || {};
            const isAuthorized = role ? hasUserRole(user, role) : true;

            if (!isAuthenticated) {
                return (
                    <BaseLayout {...this.props.auth}>
                        <BasePage className="">
                            <h1>You&apos;re not allowed to view this page, Login to view this page</h1>
                        </BasePage>
                    </BaseLayout>
                );
            }

            if (!isAuthorized) {
                return (
                    <BaseLayout {...this.props.auth}>
                        <BasePage className="">
                            <h1>You&apos;re not authorized to access this page</h1>
                        </BasePage>
                    </BaseLayout>
                );
            }

            return <Component {...this.props} />;
        }

        render() {
            return this.renderProtectedPage();
        }
    };

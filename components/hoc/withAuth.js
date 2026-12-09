import React from 'react';
import BaseLayout from '../layouts/BaseLayout';
import BasePage from '../BasePage';

const namespace = (process.env.NEXT_PUBLIC_AUTH0_NAMESPACE || 'https://guhaprasaanth.com').replace(/\/+$/, '');

export default (role) => (Component) =>
    class withAuth extends React.Component {
        static async getInitialProps(args) {
            const pageProps =
                Component.getInitialProps && (await Component.getInitialProps(args));
            return { ...pageProps };
        }

        hasRole(user, requiredRole) {
            if (!user) return false;
            const rolesClaim = user[`${namespace}/roles`];
            if (Array.isArray(rolesClaim)) {
                return rolesClaim.includes(requiredRole);
            }
            const legacyRole = user[`${namespace}/role`];
            return legacyRole === requiredRole;
        }

        renderProtectedPage() {
            const { isAuthenticated, user } = this.props.auth || {};
            const isAuthorized = role ? this.hasRole(user, role) : true;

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

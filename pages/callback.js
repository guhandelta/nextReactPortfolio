import React from 'react';
import BaseLayout from '../components/layouts/BaseLayout';
import BasePage from '../components/BasePage';
import auth0Client from '../services/auth0';
import { withRouter } from 'next/router';

class Callback extends React.Component {
    state = {
        error: null,
    };

    async componentDidMount() {
        try {
            await auth0Client.handleAuthentication();
            this.props.router.push('/');
        } catch (err) {
            this.setState({
                error: err?.errorDescription || err?.message || 'Authentication failed.',
            });
        }
    }

    render() {
        const { error } = this.state;
        return (
            <BaseLayout {...this.props.auth}>
                <BasePage className="blog-page">
                    {error ? (
                        <div>
                            <h1>Login failed</h1>
                            <p>{error}</p>
                        </div>
                    ) : (
                        <h1>Verifying the login.........</h1>
                    )}
                </BasePage>
            </BaseLayout>
        );
    }
}

export default withRouter(Callback);

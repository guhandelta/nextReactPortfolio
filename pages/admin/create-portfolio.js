import React from 'react';
import Link from 'next/link';
import Router from 'next/router';
import BaseLayout from '../../components/layouts/BaseLayout';
import BasePage from '../../components/BasePage';
import withAuth from '../../components/hoc/withAuth';
import PortfolioCreateForm, {
    buildPortfolioPayload,
} from '../../components/portfolios/PortfolioCreateForm';
import { createPortfolio } from '../../actions';

/**
 * Admin portfolio creation page (`/admin/create-portfolio`, gated by `withAuth('admin')`).
 * Persists new engagements via `POST /api/v1/portfolios` and navigates to the created detail page.
 */
class PortfolioNew extends React.Component {
    constructor(props) {
        super(props);
        this.state = {
            error: undefined,
        };
        this.savePortfolio = this.savePortfolio.bind(this);
    }

    savePortfolio(values, { setSubmitting }) {
        setSubmitting(true);
        const payload = buildPortfolioPayload(values);

        createPortfolio(payload)
            .then((created) => {
                setSubmitting(false);
                this.setState({ error: undefined });
                Router.push(created?.id ? `/portfolio/${created.id}` : '/portfolios');
            })
            .catch((err) => {
                const error = err?.message || err?.error || 'Server Error!';
                setSubmitting(false);
                this.setState({ error });
            });
    }

    render() {
        const { error } = this.state;
        return (
            <BaseLayout {...this.props.auth}>
                <BasePage className="admin-page">
                    <div className="admin-shell">
                        <div className="admin-top-bar">
                            <Link href="/admin" className="admin-back-link">
                                &larr; Back to Admin Dashboard
                            </Link>
                        </div>
                        <header className="admin-header">
                            <span className="admin-eyebrow">Admin Studio</span>
                            <h1>Create New Portfolio Entry</h1>
                            <p>Add a new role or project to your Cloudflare D1 portfolio archive.</p>
                        </header>
                        <PortfolioCreateForm
                            error={error}
                            onSubmit={this.savePortfolio}
                            submitLabel="Create Portfolio"
                        />
                    </div>
                </BasePage>
            </BaseLayout>
        );
    }
}

export default withAuth('admin')(PortfolioNew);

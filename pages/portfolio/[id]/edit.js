import React from 'react';
import Link from 'next/link';
import Router from 'next/router';
import BaseLayout from '../../../components/layouts/BaseLayout';
import BasePage from '../../../components/BasePage';
import withAuth from '../../../components/hoc/withAuth';
import PortfolioCreateForm, {
    portfolioToFormValues,
    buildPortfolioPayload,
} from '../../../components/portfolios/PortfolioCreateForm';
import { getPortfolioById, updatePortfolio } from '../../../actions';

/**
 * Admin portfolio edit page (`/portfolio/[id]/edit`, gated by `withAuth('admin')`).
 * Hydrates `PortfolioCreateForm` from `GET /api/v1/portfolios/:id` and persists
 * partial updates via `PATCH /api/v1/portfolios/:id`.
 */
class PortfolioEdit extends React.Component {
    static async getInitialProps({ query }) {
        let portfolio = null;
        if (query?.id) {
            try {
                portfolio = await getPortfolioById(query.id);
            } catch (err) {
                console.error(err);
            }
        }
        return { portfolio };
    }

    constructor(props) {
        super(props);
        this.state = {
            error: undefined,
        };
        this.handleUpdate = this.handleUpdate.bind(this);
    }

    handleUpdate(values, { setSubmitting }) {
        const { portfolio } = this.props;
        if (!portfolio?.id) {
            setSubmitting(false);
            return;
        }
        setSubmitting(true);
        const payload = buildPortfolioPayload(values);

        updatePortfolio(portfolio.id, payload)
            .then(() => {
                setSubmitting(false);
                this.setState({ error: undefined });
                Router.push(`/portfolio/${portfolio.id}`);
            })
            .catch((err) => {
                const error = err?.message || err?.error || 'Failed to update portfolio.';
                setSubmitting(false);
                this.setState({ error });
            });
    }

    render() {
        const { portfolio } = this.props;
        const { error } = this.state;

        return (
            <BaseLayout {...this.props.auth}>
                <BasePage className="admin-page">
                    <div className="admin-shell">
                        <div className="admin-top-bar">
                            <Link
                                href={portfolio?.id ? `/portfolio/${portfolio.id}` : '/portfolios'}
                                className="admin-back-link"
                            >
                                &larr; Back to {portfolio?.company || 'Portfolios'}
                            </Link>
                        </div>

                        {!portfolio ? (
                            <div className="admin-empty-card">
                                <h2>Portfolio Entry Not Found</h2>
                                <p>We couldn&apos;t load this portfolio entry for editing.</p>
                                <Link href="/portfolios" className="admin-btn-primary">
                                    Return to Portfolios
                                </Link>
                            </div>
                        ) : (
                            <>
                                <header className="admin-header">
                                    <h1>Edit Portfolio: {portfolio.company}</h1>
                                    <p>Update role details, highlights, or tech stack in Cloudflare D1.</p>
                                </header>
                                <PortfolioCreateForm
                                    initialValues={portfolioToFormValues(portfolio)}
                                    error={error}
                                    onSubmit={this.handleUpdate}
                                    submitLabel="Save Changes"
                                />
                            </>
                        )}
                    </div>
                </BasePage>
            </BaseLayout>
        );
    }
}

export default withAuth('admin')(PortfolioEdit);

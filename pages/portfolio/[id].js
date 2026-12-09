import React from 'react';
import BaseLayout from '../../components/layouts/BaseLayout';
import BasePage from '../../components/BasePage';
import Link from 'next/link';
import { withRouter } from 'next/router';
import { getPortfolioById } from '../../actions';
import { isSafeHttpUrl } from '../../helpers/utils';

class Portfolio extends React.Component {
    static async getInitialProps({ query }) {
        const portfolioId = query?.id;
        let portfolio = null;

        if (portfolioId) {
            try {
                portfolio = await getPortfolioById(portfolioId);
            } catch (err) {
                console.error(err);
            }
        }

        return { portfolio };
    }

    render() {
        const { portfolio } = this.props;

        if (!portfolio) {
            return (
                <BaseLayout {...this.props.auth}>
                    <BasePage className="portfolio-page" title="Portfolio Not Found">
                        <p>We could not find this portfolio entry.</p>
                        <Link href="/portfolios">Back to Portfolios</Link>
                    </BasePage>
                </BaseLayout>
            );
        }

        const dateRange = `${portfolio.startDate || ''} — ${portfolio.endDate || 'Present'}`;

        return (
            <BaseLayout {...this.props.auth}>
                <BasePage className="portfolio-page" title={portfolio.title}>
                    <p>
                        <strong>{portfolio.jobTitle}</strong> at{' '}
                        {isSafeHttpUrl(portfolio.companyWebsite) ? (
                            <a
                                href={portfolio.companyWebsite}
                                target="_blank"
                                rel="noopener noreferrer"
                            >
                                {portfolio.company}
                            </a>
                        ) : (
                            portfolio.company
                        )}
                    </p>
                    <p>
                        {portfolio.location} · {dateRange}
                    </p>
                    <p>{portfolio.description}</p>

                    {Array.isArray(portfolio.highlights) && portfolio.highlights.length > 0 && (
                        <div>
                            <h4>Highlights</h4>
                            <ul>
                                {portfolio.highlights.map((item, idx) => (
                                    <li key={idx}>{item}</li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {Array.isArray(portfolio.techStack) && portfolio.techStack.length > 0 && (
                        <p>
                            <strong>Tech Stack:</strong> {portfolio.techStack.join(', ')}
                        </p>
                    )}

                    <p>
                        <Link href="/portfolios">&larr; Back to Portfolios</Link>
                    </p>
                </BasePage>
            </BaseLayout>
        );
    }
}

export default withRouter(Portfolio);

import React from 'react';
import Link from 'next/link';
import BaseLayout from '../components/layouts/BaseLayout';
import BasePage from '../components/BasePage';
import PortfolioCard from '../components/portfolios/PortfolioCard';
import { getPortfolios, deletePortfolio } from '../actions';
import { isAdminUser } from '../helpers/authUtils';

class Portfolios extends React.Component {
    static async getInitialProps() {
        let portfolios = [];
        let loadError = false;
        try {
            const data = await getPortfolios();
            portfolios = Array.isArray(data) ? data : [];
        } catch (err) {
            console.error(err);
            loadError = true;
        }

        return { portfolios, loadError };
    }

    constructor(props) {
        super(props);
        this.state = {
            selectedTech: 'All',
            portfolios: Array.isArray(props.portfolios) ? props.portfolios : [],
            actionError: null,
        };
        this.handleDeletePortfolio = this.handleDeletePortfolio.bind(this);
    }

    async handleDeletePortfolio(portfolio) {
        if (!portfolio?.id) return;
        const confirmed = window.confirm(
            `Delete "${portfolio.company} — ${portfolio.jobTitle || portfolio.title}"? This cannot be undone.`
        );
        if (!confirmed) return;

        try {
            await deletePortfolio(portfolio.id);
            this.setState((prev) => ({
                portfolios: prev.portfolios.filter((p) => p.id !== portfolio.id),
                actionError: null,
            }));
        } catch (err) {
            this.setState({
                actionError: err?.message || 'Failed to delete portfolio entry.',
            });
        }
    }

    getTopTechFilters(portfolios) {
        const counts = new Map();
        portfolios.forEach((p) => {
            if (!Array.isArray(p.techStack)) return;
            p.techStack.forEach((tech) => {
                const key = String(tech).trim();
                if (!key) return;
                counts.set(key, (counts.get(key) || 0) + 1);
            });
        });

        const sorted = Array.from(counts.entries())
            .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
            .slice(0, 8)
            .map(([tech]) => tech);

        return ['All', ...sorted];
    }

    render() {
        const { loadError, auth } = this.props;
        const { selectedTech, portfolios, actionError } = this.state;
        const isAdmin = Boolean(auth?.isAuthenticated && isAdminUser(auth?.user));

        const techFilters = this.getTopTechFilters(portfolios);
        const filtered =
            selectedTech === 'All'
                ? portfolios
                : portfolios.filter(
                      (p) =>
                          Array.isArray(p.techStack) &&
                          p.techStack.some(
                              (t) => t.toLowerCase() === selectedTech.toLowerCase()
                          )
                  );

        const uniqueTechCount = new Set(
            portfolios.flatMap((p) => (Array.isArray(p.techStack) ? p.techStack : []))
        ).size;

        return (
            <BaseLayout {...this.props.auth}>
                <BasePage className="portfolio-page">
                    <div className="portfolio-shell">
                        <header className="portfolio-hero">
                            <div className="portfolio-hero-inner">
                                <div className="portfolio-hero-copy">
                                    <span className="portfolio-hero-eyebrow">
                                        Experience &amp; Projects
                                    </span>
                                    <h1 className="portfolio-hero-title">
                                        Portfolio &amp; Career Archive
                                    </h1>
                                    <p className="portfolio-hero-subtitle">
                                        Production UI architectures, full-stack platforms, and
                                        cloud migrations shipped across fintech, healthcare,
                                        enterprise, and research teams.
                                    </p>
                                    {isAdmin && (
                                        <div className="admin-hero-actions">
                                            <Link href="/admin/create-portfolio" className="admin-hero-btn">
                                                + New Portfolio Entry
                                            </Link>
                                        </div>
                                    )}
                                </div>
                                {portfolios.length > 0 && (
                                    <div className="portfolio-hero-stats">
                                        <div className="portfolio-hero-stat">
                                            <span className="portfolio-hero-stat-value">
                                                {portfolios.length}
                                            </span>
                                            <span className="portfolio-hero-stat-label">
                                                Engagements
                                            </span>
                                        </div>
                                        <div className="portfolio-hero-stat">
                                            <span className="portfolio-hero-stat-value">
                                                {uniqueTechCount}
                                            </span>
                                            <span className="portfolio-hero-stat-label">
                                                Technologies
                                            </span>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </header>

                        {!loadError && techFilters.length > 1 && (
                            <div className="portfolio-filters" role="group" aria-label="Filter by technology">
                                {techFilters.map((tech) => (
                                    <button
                                        key={tech}
                                        type="button"
                                        onClick={() => this.setState({ selectedTech: tech })}
                                        className={`portfolio-filter-pill ${
                                            selectedTech === tech ? 'is-active' : ''
                                        }`}
                                    >
                                        {tech}
                                    </button>
                                ))}
                            </div>
                        )}

                        {actionError && (
                            <div className="alert alert-danger mb-4" role="alert">
                                {actionError}
                            </div>
                        )}

                        {loadError ? (
                            <div className="portfolio-empty-state">
                                <h3>Portfolios Unavailable</h3>
                                <p>
                                    We couldn&apos;t load the portfolio archive right now. Please
                                    try again shortly.
                                </p>
                            </div>
                        ) : filtered.length === 0 ? (
                            <div className="portfolio-empty-state">
                                <h3>No Matching Entries</h3>
                                <p>No portfolio entries matched the selected technology filter.</p>
                                {selectedTech !== 'All' && (
                                    <button
                                        type="button"
                                        className="portfolio-filter-pill is-active"
                                        onClick={() => this.setState({ selectedTech: 'All' })}
                                    >
                                        Show All
                                    </button>
                                )}
                            </div>
                        ) : (
                            <div className="portfolio-grid">
                                {filtered.map((portfolio, index) => (
                                    <PortfolioCard
                                        key={portfolio.id || index}
                                        portfolio={portfolio}
                                        isAdmin={isAdmin}
                                        onDelete={this.handleDeletePortfolio}
                                    />
                                ))}
                            </div>
                        )}
                    </div>
                </BasePage>
            </BaseLayout>
        );
    }
}

export default Portfolios;

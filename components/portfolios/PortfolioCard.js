import React from 'react';
import Link from 'next/link';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatMonthYear(dateStr) {
    if (typeof dateStr !== 'string' || !dateStr.trim()) return '';
    const match = dateStr.match(/^(\d{4})-(\d{2})/);
    if (!match) return dateStr;
    const year = match[1];
    const monthIndex = parseInt(match[2], 10) - 1;
    if (monthIndex < 0 || monthIndex > 11) return year;
    return `${MONTHS[monthIndex]} ${year}`;
}

const MapPinIcon = () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
        <circle cx="12" cy="10" r="3" />
    </svg>
);

const ArrowRightIcon = () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <line x1="5" y1="12" x2="19" y2="12" />
        <polyline points="12 5 19 12 12 19" />
    </svg>
);

const MAX_VISIBLE_TECH = 4;

/**
 * Summary card for a single portfolio engagement on `/portfolios`.
 * When `isAdmin` is true, renders separate Edit/Delete controls outside the `<Link>`
 * wrapper so admin actions never trigger card navigation.
 *
 * @param {{ portfolio: Record<string, any>, isAdmin?: boolean, onDelete?: (portfolio: any) => void }} props
 */
const PortfolioCard = ({ portfolio, isAdmin = false, onDelete }) => {
    if (!portfolio) return null;

    const startLabel = formatMonthYear(portfolio.startDate);
    const endLabel = portfolio.endDate ? formatMonthYear(portfolio.endDate) : 'Present';
    const dateRange = startLabel ? `${startLabel} – ${endLabel}` : '';
    const techStack = Array.isArray(portfolio.techStack) ? portfolio.techStack : [];
    const visibleTech = techStack.slice(0, MAX_VISIBLE_TECH);
    const extraTechCount = techStack.length - visibleTech.length;
    const highlightsCount = Array.isArray(portfolio.highlights) ? portfolio.highlights.length : 0;

    const handleDeleteClick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (onDelete) {
            onDelete(portfolio);
        }
    };

    return (
        <div className="portfolio-card-wrap">
            <Link href={`/portfolio/${portfolio.id}`} className="portfolio-card-link">
                <article className="portfolio-card">
                    <div className="portfolio-card-top">
                        <span className="portfolio-card-role">
                            {portfolio.jobTitle || portfolio.title}
                        </span>
                        {dateRange && <span className="portfolio-card-date">{dateRange}</span>}
                    </div>

                    <h3 className="portfolio-card-company">{portfolio.company}</h3>

                    {portfolio.location && (
                        <div className="portfolio-card-location">
                            <MapPinIcon />
                            <span>{portfolio.location}</span>
                        </div>
                    )}

                    <p className="portfolio-card-summary">
                        {portfolio.summary || portfolio.description}
                    </p>

                    {visibleTech.length > 0 && (
                        <div className="portfolio-card-tech">
                            {visibleTech.map((tech, idx) => (
                                <span key={idx} className="portfolio-card-chip">
                                    {tech}
                                </span>
                            ))}
                            {extraTechCount > 0 && (
                                <span className="portfolio-card-chip is-more">
                                    +{extraTechCount}
                                </span>
                            )}
                        </div>
                    )}

                    <div className="portfolio-card-footer">
                        <span className="portfolio-card-meta">
                            {highlightsCount > 0
                                ? `${highlightsCount} key highlight${highlightsCount > 1 ? 's' : ''}`
                                : portfolio.title}
                        </span>
                        <span className="portfolio-card-cta">
                            View details <ArrowRightIcon />
                        </span>
                    </div>
                </article>
            </Link>
            {isAdmin && (
                <div className="portfolio-card-admin">
                    <Link
                        href={`/portfolio/${portfolio.id}/edit`}
                        className="admin-inline-btn"
                    >
                        Edit
                    </Link>
                    <button
                        type="button"
                        onClick={handleDeleteClick}
                        className="admin-inline-btn is-danger"
                    >
                        Delete
                    </button>
                </div>
            )}
        </div>
    );
};

export default PortfolioCard;

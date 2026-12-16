import React from 'react';
import Link from 'next/link';
import Router, { withRouter } from 'next/router';
import { Row, Col } from 'reactstrap';
import BaseLayout from '../../components/layouts/BaseLayout';
import BasePage from '../../components/BasePage';
import { getPortfolioById, getPortfolios, deletePortfolio } from '../../actions';
import { isSafeHttpUrl } from '../../helpers/utils';
import { isAdminUser } from '../../helpers/authUtils';

const MONTHS = [ 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec' ];

function formatMonthYear( dateStr ) {
    if ( typeof dateStr !== 'string' || !dateStr.trim() ) return '';
    const match = dateStr.match( /^(\d{4})-(\d{2})/ );
    if ( !match ) return dateStr;
    const year = match[ 1 ];
    const monthIndex = parseInt( match[ 2 ], 10 ) - 1;
    if ( monthIndex < 0 || monthIndex > 11 ) return year;
    return `${ MONTHS[ monthIndex ] } ${ year }`;
}

function formatDuration( startStr, endStr ) {
    if ( typeof startStr !== 'string' ) return '';
    const sMatch = startStr.match( /^(\d{4})-(\d{2})/ );
    if ( !sMatch ) return '';
    const startYear = parseInt( sMatch[ 1 ], 10 );
    const startMonth = parseInt( sMatch[ 2 ], 10 );

    let endYear;
    let endMonth;
    if ( typeof endStr === 'string' && endStr.trim() ) {
        const eMatch = endStr.match( /^(\d{4})-(\d{2})/ );
        if ( !eMatch ) return '';
        endYear = parseInt( eMatch[ 1 ], 10 );
        endMonth = parseInt( eMatch[ 2 ], 10 );
    } else {
        return '';
    }

    const totalMonths = ( endYear - startYear ) * 12 + ( endMonth - startMonth ) + 1;
    if ( totalMonths <= 0 ) return '';
    const years = Math.floor( totalMonths / 12 );
    const months = totalMonths % 12;
    const parts = [];
    if ( years > 0 ) parts.push( `${ years } yr${ years > 1 ? 's' : '' }` );
    if ( months > 0 ) parts.push( `${ months } mo${ months > 1 ? 's' : '' }` );
    return parts.join( ' ' );
}

const ArrowLeftIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <line x1="19" y1="12" x2="5" y2="12" />
        <polyline points="12 19 5 12 12 5" />
    </svg>
);

const ExternalLinkIcon = () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
        <polyline points="15 3 21 3 21 9" />
        <line x1="10" y1="14" x2="21" y2="3" />
    </svg>
);

const CalendarIcon = () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
        <line x1="16" y1="2" x2="16" y2="6" />
        <line x1="8" y1="2" x2="8" y2="6" />
        <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
);

const MapPinIcon = () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
        <circle cx="12" cy="10" r="3" />
    </svg>
);

const BriefcaseIcon = () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
        <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
    </svg>
);

const ArrowRightIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <line x1="5" y1="12" x2="19" y2="12" />
        <polyline points="12 5 19 12 12 19" />
    </svg>
);

const CheckIcon = () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <polyline points="20 6 9 17 4 12" />
    </svg>
);

class Portfolio extends React.Component {
    static async getInitialProps( { query } ) {
        const portfolioId = query?.id;
        let portfolio = null;
        let prevPortfolio = null;
        let nextPortfolio = null;

        if ( portfolioId ) {
            const [ detailResult, listResult ] = await Promise.allSettled( [
                getPortfolioById( portfolioId ),
                getPortfolios(),
            ] );

            if ( detailResult.status === 'fulfilled' ) {
                portfolio = detailResult.value;
            } else {
                console.error( detailResult.reason );
            }

            if ( listResult.status === 'fulfilled' && Array.isArray( listResult.value ) ) {
                const idx = listResult.value.findIndex( ( item ) => item.id === portfolioId );
                if ( idx !== -1 ) {
                    prevPortfolio = idx > 0 ? listResult.value[ idx - 1 ] : null;
                    nextPortfolio =
                        idx < listResult.value.length - 1 ? listResult.value[ idx + 1 ] : null;
                }
            }
        }

        return { portfolio, prevPortfolio, nextPortfolio };
    }

    constructor( props ) {
        super( props );
        this.state = {
            deleting: false,
            deleteError: null,
        };
        this.handleDelete = this.handleDelete.bind( this );
    }

    async handleDelete() {
        const { portfolio } = this.props;
        if ( !portfolio?.id ) return;
        const confirmed = window.confirm(
            `Delete "${ portfolio.company } — ${ portfolio.jobTitle || portfolio.title }"? This cannot be undone.`
        );
        if ( !confirmed ) return;

        this.setState( { deleting: true, deleteError: null } );
        try {
            await deletePortfolio( portfolio.id );
            Router.push( '/portfolios' );
        } catch ( err ) {
            this.setState( {
                deleting: false,
                deleteError: err?.message || 'Failed to delete portfolio entry.',
            } );
        }
    }

    render() {
        const { portfolio, prevPortfolio, nextPortfolio, auth } = this.props;
        const { deleting, deleteError } = this.state;
        const isAdmin = Boolean( auth?.isAuthenticated && isAdminUser( auth?.user ) );

        if ( !portfolio ) {
            const descriptionParagraphs = ( portfolio.description || '' )
            .split( /\n{2,}/ )
            .map( ( p ) => p.trim() )
            .filter( Boolean );

        return (
                <BaseLayout { ...this.props.auth }>
                    <BasePage className="portfolio-detail-page">
                        <div className="pd-shell">
                            <div className="pd-empty-state">
                                <h2>Portfolio Entry Not Found</h2>
                                <p>
                                    We couldn&apos;t find this experience record. It may have been
                                    moved or removed.
                                </p>
                                <Link href="/portfolios" className="pd-btn-primary">
                                    <ArrowLeftIcon /> Back to Portfolios
                                </Link>
                            </div>
                        </div>
                    </BasePage>
                </BaseLayout>
            );
        }

        const startLabel = formatMonthYear( portfolio.startDate );
        const endLabel = portfolio.endDate ? formatMonthYear( portfolio.endDate ) : 'Present';
        const dateRange = startLabel ? `${ startLabel } — ${ endLabel }` : endLabel;
        const duration = formatDuration( portfolio.startDate, portfolio.endDate );
        const hasWebsite = isSafeHttpUrl( portfolio.companyWebsite );
        const highlights = Array.isArray( portfolio.highlights ) ? portfolio.highlights : [];
        const techStack = Array.isArray( portfolio.techStack ) ? portfolio.techStack : [];
        const showSummary =
            portfolio.summary &&
            portfolio.summary.trim() !== ( portfolio.description || '' ).trim();

        const descriptionParagraphs = ( portfolio.description || '' )
            .split( /\n{2,}/ )
            .map( ( p ) => p.trim() )
            .filter( Boolean );

        return (
            <BaseLayout { ...this.props.auth }>
                <BasePage className="portfolio-detail-page">
                    <div className="pd-shell">
                        <Link href="/portfolios" className="pd-back-link">
                            <ArrowLeftIcon /> All Experience &amp; Projects
                        </Link>

                        {/* Executive Hero Header */ }
                        <header className="pd-hero">
                            <div className="pd-hero-inner">
                                <span className="pd-role-badge">
                                    { portfolio.jobTitle || 'Experience' }
                                </span>

                                <h1 className="pd-title">{ portfolio.title }</h1>

                                <div className="pd-company-row">
                                    <span className="pd-company-name">{ portfolio.company }</span>
                                    { hasWebsite && (
                                        <a
                                            href={ portfolio.companyWebsite }
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="pd-website-pill"
                                        >
                                            Visit Company <ExternalLinkIcon />
                                        </a>
                                    ) }
                                </div>

                                { showSummary && <p className="pd-summary">{ portfolio.summary }</p> }

                                <div className="pd-meta-strip">
                                    { portfolio.location && (
                                        <span className="pd-meta-item">
                                            <MapPinIcon /> { portfolio.location }
                                        </span>
                                    ) }
                                    <span className="pd-meta-item">
                                        <CalendarIcon /> { dateRange }
                                        { duration ? ` (${ duration })` : '' }
                                    </span>
                                    { portfolio.jobTitle && (
                                        <span className="pd-meta-item">
                                            <BriefcaseIcon /> { portfolio.jobTitle }
                                        </span>
                                    ) }
                                </div>
                            </div>
                        </header>

                        {/* Main 2-Column Content */ }
                        <Row>
                            <Col lg="8">
                                <section className="pd-card">
                                    <h2 className="pd-card-title">Overview</h2>
                                    <div className="pd-description-stack">
                                        { descriptionParagraphs.map( ( paragraph, idx ) => (
                                            <p key={ idx } className="pd-description">
                                                { paragraph }
                                            </p>
                                        ) ) }
                                    </div>
                                </section>

                                { highlights.length > 0 && (
                                    <section className="pd-card">
                                        <h2 className="pd-card-title">Key Contributions &amp; Impact</h2>
                                        <ul className="pd-highlights-list">
                                            { highlights.map( ( item, idx ) => (
                                                <li key={ idx }>
                                                    <span className="pd-check-icon" aria-hidden="true">
                                                        <CheckIcon />
                                                    </span>
                                                    <span>{ item }</span>
                                                </li>
                                            ) ) }
                                        </ul>
                                    </section>
                                ) }
                            </Col>

                            <Col lg="4">
                                <aside className="pd-sidebar">
                                    { techStack.length > 0 && (
                                        <section className="pd-card">
                                            <h2 className="pd-card-title">Technologies Used</h2>
                                            <div className="pd-tech-chips">
                                                { techStack.map( ( tech, idx ) => (
                                                    <span key={ idx } className="pd-tech-chip">
                                                        { tech }
                                                    </span>
                                                ) ) }
                                            </div>
                                        </section>
                                    ) }

                                    <section className="pd-card">
                                        <h2 className="pd-card-title">Engagement Details</h2>
                                        <dl className="pd-facts-list">
                                            <div className="pd-fact-row">
                                                <dt>Organization</dt>
                                                <dd>{ portfolio.company }</dd>
                                            </div>
                                            <div className="pd-fact-row">
                                                <dt>Role</dt>
                                                <dd>{ portfolio.jobTitle || portfolio.title }</dd>
                                            </div>
                                            { portfolio.location && (
                                                <div className="pd-fact-row">
                                                    <dt>Location</dt>
                                                    <dd>{ portfolio.location }</dd>
                                                </div>
                                            ) }
                                            <div className="pd-fact-row">
                                                <dt>Timeline</dt>
                                                <dd>
                                                    { dateRange }
                                                    { duration ? ` · ${ duration }` : '' }
                                                </dd>
                                            </div>
                                        </dl>

                                        <div className="pd-sidebar-actions">
                                            { hasWebsite && (
                                                <a
                                                    href={ portfolio.companyWebsite }
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="pd-btn-primary"
                                                >
                                                    Visit { portfolio.company } <ExternalLinkIcon />
                                                </a>
                                            ) }
                                            <Link href="/portfolios" className="pd-btn-outline">
                                                <ArrowLeftIcon /> Browse All Experience
                                            </Link>
                                            { isAdmin && (
                                                <>
                                                    <Link
                                                        href={ `/portfolio/${ portfolio.id }/edit` }
                                                        className="pd-btn-outline"
                                                    >
                                                        Edit Entry
                                                    </Link>
                                                    <button
                                                        type="button"
                                                        onClick={ this.handleDelete }
                                                        disabled={ deleting }
                                                        className="admin-btn-danger-outline"
                                                    >
                                                        { deleting ? 'Deleting...' : 'Delete Entry' }
                                                    </button>
                                                </>
                                            ) }
                                        </div>
                                        { deleteError && (
                                            <p className="text-danger small mt-2 mb-0">
                                                { deleteError }
                                            </p>
                                        ) }
                                    </section>
                                </aside>
                            </Col>
                        </Row>

                        { ( prevPortfolio || nextPortfolio ) && (
                            <nav className="pd-pager" aria-label="Adjacent portfolio roles">
                                { prevPortfolio ? (
                                    <Link
                                        href={ `/portfolio/${ prevPortfolio.id }` }
                                        className="pd-pager-card"
                                    >
                                        <span className="pd-pager-label">
                                            <ArrowLeftIcon /> Newer Role
                                        </span>
                                        <span className="pd-pager-company">
                                            { prevPortfolio.company }
                                        </span>
                                        <span className="pd-pager-role">
                                            { prevPortfolio.jobTitle || prevPortfolio.title }
                                        </span>
                                    </Link>
                                ) : (
                                    <div />
                                ) }

                                { nextPortfolio ? (
                                    <Link
                                        href={ `/portfolio/${ nextPortfolio.id }` }
                                        className="pd-pager-card is-next"
                                    >
                                        <span className="pd-pager-label">
                                            Earlier Role <ArrowRightIcon />
                                        </span>
                                        <span className="pd-pager-company">
                                            { nextPortfolio.company }
                                        </span>
                                        <span className="pd-pager-role">
                                            { nextPortfolio.jobTitle || nextPortfolio.title }
                                        </span>
                                    </Link>
                                ) : (
                                    <div />
                                ) }
                            </nav>
                        ) }
                    </div>
                </BasePage>
            </BaseLayout>
        );
    }
}

export default withRouter( Portfolio );

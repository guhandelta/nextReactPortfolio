import React from 'react';
import Link from 'next/link';
import BaseLayout from '../../components/layouts/BaseLayout';
import BasePage from '../../components/BasePage';
import withAuth from '../../components/hoc/withAuth';
import {
    getAdminStats,
    getPortfolios,
    getUserBlogs,
    updateBlog,
    deleteBlog,
} from '../../actions';
import { formatBlogDate } from '../../helpers/blogUtils';

function formatShortDay(isoDate) {
    if (typeof isoDate !== 'string') return '';
    const match = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!match) return isoDate;
    return `${match[2]}/${match[3]}`;
}

function formatPortfolioSpan(startDate, endDate) {
    const start = typeof startDate === 'string' && startDate.length >= 7 ? startDate.slice(0, 7) : '';
    const end = typeof endDate === 'string' && endDate.length >= 7 ? endDate.slice(0, 7) : 'Present';
    return start ? `${start} – ${end}` : end;
}

/**
 * Admin Command Center (`/admin`, gated by `withAuth('admin')`).
 *
 * Shows live Cloudflare D1 site-visit analytics, blog/comment/portfolio KPIs,
 * a dedicated Create Content section linking to `/admin/create-blog` and
 * `/admin/create-portfolio`, blog management controls, and recent portfolio entries.
 */
class AdminDashboard extends React.Component {
    static async getInitialProps({ req }) {
        const [blogsResult, statsResult, portfoliosResult] = await Promise.allSettled([
            getUserBlogs(req),
            getAdminStats(req),
            getPortfolios(),
        ]);

        const blogs =
            blogsResult.status === 'fulfilled' && Array.isArray(blogsResult.value)
                ? blogsResult.value
                : [];
        const loadError =
            blogsResult.status === 'rejected'
                ? blogsResult.reason?.message || 'Unable to load your blog posts.'
                : null;
        const stats = statsResult.status === 'fulfilled' ? statsResult.value : null;
        const portfolios =
            portfoliosResult.status === 'fulfilled' && Array.isArray(portfoliosResult.value)
                ? portfoliosResult.value
                : [];

        return { blogs, loadError, stats, portfolios };
    }

    constructor(props) {
        super(props);
        this.state = {
            blogs: Array.isArray(props.blogs) ? props.blogs : [],
            portfolios: Array.isArray(props.portfolios) ? props.portfolios : [],
            stats: props.stats || null,
            statsLoading: false,
            statsError: null,
            filter: 'all',
            busyId: null,
            error: props.loadError || null,
        };
        this.refreshStats = this.refreshStats.bind(this);
    }

    componentDidMount() {
        if (!this.state.stats) {
            this.refreshStats();
        }
    }

    async refreshStats() {
        this.setState({ statsLoading: true, statsError: null });
        try {
            const stats = await getAdminStats();
            this.setState({ stats, statsLoading: false });
        } catch (err) {
            this.setState({
                statsLoading: false,
                statsError: err?.message || 'Unable to load live analytics.',
            });
        }
    }

    async handleToggleStatus(blog) {
        const nextStatus = blog.status === 'published' ? 'draft' : 'published';
        this.setState({ busyId: blog.id, error: null });
        try {
            const updated = await updateBlog(blog.id, { status: nextStatus });
            this.setState((prev) => ({
                blogs: prev.blogs.map((item) => (item.id === blog.id ? updated : item)),
                busyId: null,
            }));
        } catch (err) {
            this.setState({
                busyId: null,
                error: err?.message || 'Failed to update blog status.',
            });
        }
    }

    async handleDelete(blog) {
        const confirmed = window.confirm(
            `Delete "${blog.title}"? It will be removed from your dashboard and public blog.`
        );
        if (!confirmed) return;

        this.setState({ busyId: blog.id, error: null });
        try {
            await deleteBlog(blog.id);
            this.setState((prev) => ({
                blogs: prev.blogs.filter((item) => item.id !== blog.id),
                busyId: null,
            }));
        } catch (err) {
            this.setState({
                busyId: null,
                error: err?.message || 'Failed to delete blog post.',
            });
        }
    }

    render() {
        const {
            blogs,
            portfolios,
            stats,
            statsLoading,
            statsError,
            filter,
            busyId,
            error,
        } = this.state;

        const publishedCount = blogs.filter((b) => b.status === 'published').length;
        const draftCount = blogs.filter((b) => b.status === 'draft').length;
        const visibleBlogs =
            filter === 'all' ? blogs : blogs.filter((b) => b.status === filter);

        const visits = stats?.visits || {
            total: 0,
            today: 0,
            last7Days: 0,
            last30Days: 0,
            dailySeries: [],
            topPages: [],
        };
        const blogStats = stats?.blogs || {
            total: blogs.length,
            published: publishedCount,
            drafts: draftCount,
            totalComments: 0,
            uniqueTags: 0,
        };
        const portfolioStats = stats?.portfolios || {
            total: portfolios.length,
            currentRoles: portfolios.filter((p) => !p.endDate).length,
            uniqueCompanies: new Set(
                portfolios.map((p) => (p.company || '').toLowerCase()).filter(Boolean)
            ).size,
            uniqueTechCount: 0,
        };

        const dailySeries = Array.isArray(visits.dailySeries) ? visits.dailySeries : [];
        const maxDayCount = Math.max(1, ...dailySeries.map((d) => d.count));
        const topPages = Array.isArray(visits.topPages) ? visits.topPages : [];
        const maxPageCount = Math.max(1, ...topPages.map((p) => p.count));
        const recentPortfolios = portfolios.slice(0, 5);

        return (
            <BaseLayout {...this.props.auth}>
                <BasePage className="admin-page">
                    <div className="admin-shell">
                        <header className="admin-header admin-header-split">
                            <div>
                                <span className="admin-eyebrow">Admin Command Center</span>
                                <h1>Site Analytics &amp; Content Studio</h1>
                                <p>
                                    Monitor live Cloudflare D1 traffic, blog engagement, and
                                    manage every article and portfolio entry from one place.
                                </p>
                            </div>
                            <div className="admin-header-actions">
                                <button
                                    type="button"
                                    onClick={this.refreshStats}
                                    disabled={statsLoading}
                                    className="admin-btn-secondary"
                                >
                                    {statsLoading ? 'Refreshing...' : 'Refresh Stats'}
                                </button>
                            </div>
                        </header>

                        {/* Section 1: Create Content */}
                        <section className="admin-section" aria-label="Create content">
                            <div className="admin-section-heading">
                                <h2>Create New Content</h2>
                                <p>Jump directly into the blog editor or portfolio builder.</p>
                            </div>
                            <div className="admin-create-grid">
                                <div className="admin-create-card">
                                    <div>
                                        <span className="admin-create-kicker">Blog Studio</span>
                                        <h3>Write a Blog Article</h3>
                                        <p>
                                            Draft with live HTML preview, tags, and publish
                                            directly to `/blog`.
                                        </p>
                                    </div>
                                    <Link
                                        href="/admin/create-blog"
                                        className="admin-btn-primary"
                                    >
                                        + Create Blog Post
                                    </Link>
                                </div>
                                <div className="admin-create-card">
                                    <div>
                                        <span className="admin-create-kicker">Career Archive</span>
                                        <h3>Add a Portfolio Engagement</h3>
                                        <p>
                                            Publish a new role, highlights, company details, and
                                            tech stack to `/portfolios`.
                                        </p>
                                    </div>
                                    <Link
                                        href="/admin/create-portfolio"
                                        className="admin-btn-primary"
                                    >
                                        + Create Portfolio
                                    </Link>
                                </div>
                            </div>
                        </section>

                        {/* Section 2: Site & Content Statistics */}
                        <section className="admin-section" aria-label="Site statistics">
                            <div className="admin-section-heading">
                                <h2>Site &amp; Content Statistics</h2>
                                <p>Live aggregated metrics powered by Cloudflare D1.</p>
                            </div>

                            {statsError && (
                                <div className="alert alert-warning mb-3" role="alert">
                                    {statsError}
                                </div>
                            )}

                            <div className="admin-stats-grid">
                                <div className="admin-stat-card">
                                    <span className="admin-stat-label">Site Visits</span>
                                    <strong className="admin-stat-value">{visits.total}</strong>
                                    <span className="admin-stat-sub">
                                        Today: {visits.today} &middot; Last 7 days: {visits.last7Days}
                                    </span>
                                </div>
                                <div className="admin-stat-card">
                                    <span className="admin-stat-label">Blog Stats</span>
                                    <strong className="admin-stat-value">
                                        {blogStats.published} Published
                                    </strong>
                                    <span className="admin-stat-sub">
                                        {blogStats.drafts} Drafts &middot; {blogStats.uniqueTags} Tags
                                    </span>
                                </div>
                                <div className="admin-stat-card">
                                    <span className="admin-stat-label">Portfolio Stats</span>
                                    <strong className="admin-stat-value">
                                        {portfolioStats.total} Entries
                                    </strong>
                                    <span className="admin-stat-sub">
                                        {portfolioStats.uniqueCompanies} Companies &middot;{' '}
                                        {portfolioStats.uniqueTechCount} Technologies
                                    </span>
                                </div>
                                <div className="admin-stat-card">
                                    <span className="admin-stat-label">Reader Engagement</span>
                                    <strong className="admin-stat-value">
                                        {blogStats.totalComments} Comments
                                    </strong>
                                    <span className="admin-stat-sub">
                                        30-day visits: {visits.last30Days}
                                    </span>
                                </div>
                            </div>

                            <div className="admin-analytics-grid">
                                <div className="admin-analytics-card">
                                    <h3>7-Day Traffic Trend</h3>
                                    {dailySeries.length === 0 ? (
                                        <p className="admin-empty-hint">
                                            Daily traffic bars will appear once visit stats load.
                                        </p>
                                    ) : (
                                        <div className="admin-bar-chart" role="img" aria-label="7-day visit bar chart">
                                            {dailySeries.map((day) => {
                                                const heightPct = Math.max(
                                                    day.count > 0 ? 10 : 4,
                                                    Math.round((day.count / maxDayCount) * 100)
                                                );
                                                return (
                                                    <div key={day.date} className="admin-bar-col">
                                                        <span className="admin-bar-count">
                                                            {day.count}
                                                        </span>
                                                        <div className="admin-bar-track">
                                                            <div
                                                                className="admin-bar-fill"
                                                                style={{ height: `${heightPct}%` }}
                                                            />
                                                        </div>
                                                        <span className="admin-bar-label">
                                                            {formatShortDay(day.date)}
                                                        </span>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>

                                <div className="admin-analytics-card">
                                    <h3>Top Visited Pages</h3>
                                    {topPages.length === 0 ? (
                                        <p className="admin-empty-hint">
                                            Visits will appear here as readers browse public pages.
                                        </p>
                                    ) : (
                                        <ul className="admin-top-pages">
                                            {topPages.map((page) => {
                                                const widthPct = Math.max(
                                                    8,
                                                    Math.round((page.count / maxPageCount) * 100)
                                                );
                                                return (
                                                    <li key={page.path} className="admin-top-page-row">
                                                        <div className="admin-top-page-meta">
                                                            <span className="admin-top-page-path">
                                                                {page.path}
                                                            </span>
                                                            <span className="admin-top-page-count">
                                                                {page.count}
                                                            </span>
                                                        </div>
                                                        <div className="admin-top-page-track">
                                                            <div
                                                                className="admin-top-page-fill"
                                                                style={{ width: `${widthPct}%` }}
                                                            />
                                                        </div>
                                                    </li>
                                                );
                                            })}
                                        </ul>
                                    )}
                                </div>
                            </div>
                        </section>

                        {/* Section 3: Manage Blog Posts */}
                        <section className="admin-section" aria-label="Manage blog posts">
                            <div className="admin-section-heading">
                                <h2>Manage Blog Posts</h2>
                                <p>Filter drafts and published articles, toggle status, or edit.</p>
                            </div>

                            <div className="admin-filter-row" role="tablist" aria-label="Filter blogs by status">
                                <button
                                    type="button"
                                    className={`admin-filter-pill ${filter === 'all' ? 'is-active' : ''}`}
                                    onClick={() => this.setState({ filter: 'all' })}
                                >
                                    All ({blogs.length})
                                </button>
                                <button
                                    type="button"
                                    className={`admin-filter-pill ${filter === 'published' ? 'is-active' : ''}`}
                                    onClick={() => this.setState({ filter: 'published' })}
                                >
                                    Published ({publishedCount})
                                </button>
                                <button
                                    type="button"
                                    className={`admin-filter-pill ${filter === 'draft' ? 'is-active' : ''}`}
                                    onClick={() => this.setState({ filter: 'draft' })}
                                >
                                    Drafts ({draftCount})
                                </button>
                            </div>

                            {error && (
                                <div className="alert alert-danger mb-4" role="alert">
                                    {error}
                                </div>
                            )}

                            {visibleBlogs.length === 0 ? (
                                <div className="admin-empty-card">
                                    <h2>No posts in this view</h2>
                                    <p>Start a new draft or switch filters to see your articles.</p>
                                    <Link href="/admin/create-blog" className="admin-btn-primary">
                                        + Write Your First Post
                                    </Link>
                                </div>
                            ) : (
                                <div className="admin-list">
                                    {visibleBlogs.map((blog) => {
                                        const isBusy = busyId === blog.id;
                                        const isPublished = blog.status === 'published';
                                        return (
                                            <article key={blog.id} className="admin-list-row">
                                                <div className="admin-list-main">
                                                    <div className="admin-list-meta">
                                                        <span
                                                            className={`admin-status-badge ${
                                                                isPublished ? 'is-published' : 'is-draft'
                                                            }`}
                                                        >
                                                            {isPublished ? 'Published' : 'Draft'}
                                                        </span>
                                                        <span className="admin-list-date">
                                                            Updated{' '}
                                                            {formatBlogDate(blog.updatedAt || blog.createdAt)}
                                                        </span>
                                                    </div>
                                                    <h3 className="admin-list-title">{blog.title}</h3>
                                                    {blog.subTitle && (
                                                        <p className="admin-list-subtitle">
                                                            {blog.subTitle}
                                                        </p>
                                                    )}
                                                </div>

                                                <div className="admin-list-actions">
                                                    <Link
                                                        href={`/blogs/${blog.id}/edit`}
                                                        className="admin-inline-btn"
                                                    >
                                                        Edit
                                                    </Link>
                                                    <button
                                                        type="button"
                                                        disabled={isBusy}
                                                        onClick={() => this.handleToggleStatus(blog)}
                                                        className="admin-inline-btn"
                                                    >
                                                        {isBusy
                                                            ? 'Saving...'
                                                            : isPublished
                                                                ? 'Unpublish'
                                                                : 'Publish'}
                                                    </button>
                                                    {isPublished && blog.slug && (
                                                        <Link
                                                            href={`/blog/${blog.slug}`}
                                                            className="admin-inline-btn"
                                                        >
                                                            View
                                                        </Link>
                                                    )}
                                                    <button
                                                        type="button"
                                                        disabled={isBusy}
                                                        onClick={() => this.handleDelete(blog)}
                                                        className="admin-inline-btn is-danger"
                                                    >
                                                        Delete
                                                    </button>
                                                </div>
                                            </article>
                                        );
                                    })}
                                </div>
                            )}
                        </section>

                        {/* Section 4: Recent Portfolio Entries */}
                        <section className="admin-section" aria-label="Recent portfolio entries">
                            <div className="admin-section-heading admin-section-heading-split">
                                <div>
                                    <h2>Recent Portfolio Entries</h2>
                                    <p>Quickly jump to edit or view your latest engagements.</p>
                                </div>
                                <Link href="/portfolios" className="admin-btn-secondary">
                                    View All Portfolios
                                </Link>
                            </div>

                            {recentPortfolios.length === 0 ? (
                                <div className="admin-empty-card">
                                    <h2>No portfolio entries yet</h2>
                                    <p>Add your first career role or project to showcase it live.</p>
                                    <Link
                                        href="/admin/create-portfolio"
                                        className="admin-btn-primary"
                                    >
                                        + Create Portfolio
                                    </Link>
                                </div>
                            ) : (
                                <div className="admin-list">
                                    {recentPortfolios.map((entry) => (
                                        <article key={entry.id} className="admin-list-row">
                                            <div className="admin-list-main">
                                                <div className="admin-list-meta">
                                                    <span className="admin-list-date">
                                                        {formatPortfolioSpan(entry.startDate, entry.endDate)}
                                                    </span>
                                                </div>
                                                <h3 className="admin-list-title">
                                                    {entry.jobTitle || entry.title}
                                                </h3>
                                                <p className="admin-list-subtitle">{entry.company}</p>
                                            </div>
                                            <div className="admin-list-actions">
                                                <Link
                                                    href={`/portfolio/${entry.id}/edit`}
                                                    className="admin-inline-btn"
                                                >
                                                    Edit
                                                </Link>
                                                <Link
                                                    href={`/portfolio/${entry.id}`}
                                                    className="admin-inline-btn"
                                                >
                                                    View
                                                </Link>
                                            </div>
                                        </article>
                                    ))}
                                </div>
                            )}
                        </section>
                    </div>
                </BasePage>
            </BaseLayout>
        );
    }
}

export default withAuth('admin')(AdminDashboard);

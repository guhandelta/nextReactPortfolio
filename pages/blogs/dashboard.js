import React from 'react';
import Link from 'next/link';
import BaseLayout from '../../components/layouts/BaseLayout';
import BasePage from '../../components/BasePage';
import withAuth from '../../components/hoc/withAuth';
import { getUserBlogs, updateBlog, deleteBlog } from '../../actions';
import { formatBlogDate } from '../../helpers/blogUtils';

/**
 * Admin Content Studio (`/blogs/dashboard`, gated by `withAuth('admin')`).
 *
 * Loads the signed-in admin's drafts and published posts from `GET /api/v1/blogs/me`
 * and supports status filtering, one-click Publish/Unpublish (`PATCH /api/v1/blogs/:id`),
 * editing (`/blogs/:id/edit`), and soft-deletion (`status: 'deleted'`).
 */
class BlogDashboard extends React.Component {
    static async getInitialProps({ req }) {
        let blogs = [];
        let loadError = null;
        try {
            const data = await getUserBlogs(req);
            blogs = Array.isArray(data) ? data : [];
        } catch (err) {
            loadError = err?.message || 'Unable to load your blog posts.';
        }
        return { blogs, loadError };
    }

    constructor(props) {
        super(props);
        this.state = {
            blogs: Array.isArray(props.blogs) ? props.blogs : [],
            filter: 'all',
            busyId: null,
            error: props.loadError || null,
        };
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
        const { blogs, filter, busyId, error } = this.state;
        const publishedCount = blogs.filter((b) => b.status === 'published').length;
        const draftCount = blogs.filter((b) => b.status === 'draft').length;

        const visibleBlogs =
            filter === 'all' ? blogs : blogs.filter((b) => b.status === filter);

        return (
            <BaseLayout {...this.props.auth}>
                <BasePage className="admin-page">
                    <div className="admin-shell">
                        <header className="admin-header admin-header-split">
                            <div>
                                <span className="admin-eyebrow">Content Studio</span>
                                <h1>Blog &amp; Portfolio Dashboard</h1>
                                <p>
                                    Create, edit, publish, or archive articles and portfolio
                                    entries directly in Cloudflare D1.
                                </p>
                            </div>
                            <div className="admin-header-actions">
                                <Link href="/blogs/new" className="admin-btn-primary">
                                    + New Blog Post
                                </Link>
                                <Link href="/portfolioNew" className="admin-btn-secondary">
                                    + New Portfolio
                                </Link>
                            </div>
                        </header>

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
                                <Link href="/blogs/new" className="admin-btn-primary">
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
                                                        Updated {formatBlogDate(blog.updatedAt || blog.createdAt)}
                                                    </span>
                                                </div>
                                                <h2 className="admin-list-title">{blog.title}</h2>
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
                    </div>
                </BasePage>
            </BaseLayout>
        );
    }
}

export default withAuth('admin')(BlogDashboard);

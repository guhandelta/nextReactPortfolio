import React from 'react';
import Link from 'next/link';
import BaseLayout from '../components/layouts/BaseLayout';
import BasePage from '../components/BasePage';
import { getBlogs } from '../actions';
import {
    formatBlogDate,
    estimateReadingTime,
    getAuthorInitials,
    resolveBlogCoverImage,
} from '../helpers/blogUtils';
import { isAdminUser } from '../helpers/authUtils';

const ArrowRightIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <line x1="5" y1="12" x2="19" y2="12" />
        <polyline points="12 5 19 12 12 19" />
    </svg>
);

const SearchIcon = () => (
    <svg className="blog-search-box-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="11" cy="11" r="8" />
        <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
);

class Blog extends React.Component {
    static async getInitialProps() {
        let blogs = [];
        try {
            blogs = await getBlogs();
        } catch (err) {
            console.error(err);
        }
        return { blogs };
    }

    constructor(props) {
        super(props);
        this.state = {
            selectedTag: 'All',
            searchQuery: '',
        };
    }

    renderAuthorMeta(blog, author) {
        const authorName = author?.name || 'Author';
        const formattedDate = formatBlogDate(blog.createdAt);
        const readingTime = estimateReadingTime(blog.content);
        const metaParts = [formattedDate, readingTime].filter(Boolean);

        return (
            <div className="blog-author">
                <span className="blog-author-avatar" aria-hidden="true">
                    {getAuthorInitials(authorName)}
                </span>
                <div className="blog-author-info">
                    <span className="blog-author-name">{authorName}</span>
                    {metaParts.length > 0 && (
                        <span className="blog-author-meta">{metaParts.join(' · ')}</span>
                    )}
                </div>
            </div>
        );
    }

    renderFeaturedPost(entry, idx) {
        const { blog, author } = entry;
        const coverImage = resolveBlogCoverImage(blog, { fallbackToContent: true });
        const cardContent = (
            <>
                {coverImage && (
                    <div className="blog-featured-cover">
                        <img src={coverImage} alt={blog.title || 'Article cover'} decoding="async" />
                    </div>
                )}
                <div className="blog-featured-card-body">
                    <div className="blog-featured-card-top">
                        <span className="blog-featured-badge">Latest Article</span>
                        {Array.isArray(blog.tags) && blog.tags.length > 0 && (
                            <div className="blog-tags">
                                {blog.tags.map((tag, tIdx) => (
                                    <span key={tIdx} className="blog-tag-chip">
                                        {tag}
                                    </span>
                                ))}
                            </div>
                        )}
                    </div>
                    <h2 className="blog-featured-title">{blog.title}</h2>
                    {blog.subTitle && <p className="blog-featured-subtitle">{blog.subTitle}</p>}
                    <div className="blog-featured-footer">
                        {this.renderAuthorMeta(blog, author)}
                        <span className="blog-read-more">
                            Read article <ArrowRightIcon />
                        </span>
                    </div>
                </div>
            </>
        );

        return blog.slug ? (
            <Link key={blog.id || idx} href={`/blog/${blog.slug}`} className="blog-featured-card">
                {cardContent}
            </Link>
        ) : (
            <article key={blog.id || idx} className="blog-featured-card">
                {cardContent}
            </article>
        );
    }

    renderPostCard(entry, idx) {
        const { blog, author } = entry;
        const coverImage = resolveBlogCoverImage(blog, { fallbackToContent: true });
        const cardContent = (
            <>
                {coverImage && (
                    <div className="blog-card-cover">
                        <img
                            src={coverImage}
                            alt={blog.title || 'Article cover'}
                            loading="lazy"
                            decoding="async"
                        />
                    </div>
                )}
                <div className="blog-card-content">
                    {Array.isArray(blog.tags) && blog.tags.length > 0 && (
                        <div className="blog-tags">
                            {blog.tags.slice(0, 3).map((tag, tIdx) => (
                                <span key={tIdx} className="blog-tag-chip">
                                    {tag}
                                </span>
                            ))}
                        </div>
                    )}
                    <h3 className="blog-card-title">{blog.title}</h3>
                    {blog.subTitle && <p className="blog-card-subtitle">{blog.subTitle}</p>}
                    <div className="blog-card-footer">
                        {this.renderAuthorMeta(blog, author)}
                        <span className="blog-read-more">
                            Read <ArrowRightIcon />
                        </span>
                    </div>
                </div>
            </>
        );

        return blog.slug ? (
            <Link key={blog.id || idx} href={`/blog/${blog.slug}`} className="blog-card">
                {cardContent}
            </Link>
        ) : (
            <article key={blog.id || idx} className="blog-card">
                {cardContent}
            </article>
        );
    }

    render() {
        const { blogs = [], auth } = this.props;
        const { selectedTag, searchQuery } = this.state;
        const isAdmin = Boolean(auth?.isAuthenticated && isAdminUser(auth?.user));

        const validEntries = Array.isArray(blogs) ? blogs.filter((entry) => entry && entry.blog) : [];
        const allTags = Array.from(
            new Set(
                validEntries.flatMap((entry) =>
                    Array.isArray(entry.blog.tags) ? entry.blog.tags.filter(Boolean) : []
                )
            )
        );

        const normalizedQuery = searchQuery.trim().toLowerCase();
        const filteredEntries = validEntries.filter(({ blog }) => {
            const matchesTag =
                selectedTag === 'All' ||
                (Array.isArray(blog.tags) && blog.tags.includes(selectedTag));
            const matchesQuery =
                !normalizedQuery ||
                (blog.title && blog.title.toLowerCase().includes(normalizedQuery)) ||
                (blog.subTitle && blog.subTitle.toLowerCase().includes(normalizedQuery)) ||
                (Array.isArray(blog.tags) &&
                    blog.tags.some((t) => t.toLowerCase().includes(normalizedQuery)));
            return matchesTag && matchesQuery;
        });

        const isFiltering = selectedTag !== 'All' || Boolean(normalizedQuery);
        const featuredEntry = !isFiltering && filteredEntries.length > 0 ? filteredEntries[0] : null;
        const gridEntries = featuredEntry ? filteredEntries.slice(1) : filteredEntries;

        return (
            <BaseLayout {...this.props.auth}>
                <BasePage className="blog-page">
                    <section className="blog-hero">
                        <div className="blog-hero-inner">
                            <div className="blog-hero-copy">
                                <span className="blog-hero-eyebrow">Writing &amp; Engineering Notes</span>
                                <h1 className="blog-hero-title">The Journal</h1>
                                <p className="blog-hero-subtitle">
                                    Deep dives on software architecture, web systems, and ideas worth sharing.
                                </p>
                                {isAdmin && (
                                    <div className="admin-hero-actions">
                                        <Link href="/blogs/new" className="admin-hero-btn">
                                            + Write Post
                                        </Link>
                                        <Link
                                            href="/blogs/dashboard"
                                            className="admin-hero-btn is-outline"
                                        >
                                            Manage Blogs
                                        </Link>
                                    </div>
                                )}
                            </div>
                            {validEntries.length > 0 && (
                                <div className="blog-hero-stats">
                                    <div className="blog-hero-stat">
                                        <span className="blog-hero-stat-value">{validEntries.length}</span>
                                        <span className="blog-hero-stat-label">
                                            {validEntries.length === 1 ? 'Article' : 'Articles'}
                                        </span>
                                    </div>
                                    {allTags.length > 0 && (
                                        <div className="blog-hero-stat">
                                            <span className="blog-hero-stat-value">{allTags.length}</span>
                                            <span className="blog-hero-stat-label">
                                                {allTags.length === 1 ? 'Topic' : 'Topics'}
                                            </span>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </section>

                    {validEntries.length > 0 && (
                        <div className="blog-toolbar">
                            {allTags.length > 0 ? (
                                <div className="blog-tag-filters" role="group" aria-label="Filter by topic">
                                    <button
                                        type="button"
                                        className={`blog-filter-pill ${selectedTag === 'All' ? 'is-active' : ''}`}
                                        onClick={() => this.setState({ selectedTag: 'All' })}
                                    >
                                        All
                                    </button>
                                    {allTags.map((tag) => (
                                        <button
                                            key={tag}
                                            type="button"
                                            className={`blog-filter-pill ${selectedTag === tag ? 'is-active' : ''}`}
                                            onClick={() => this.setState({ selectedTag: tag })}
                                        >
                                            {tag}
                                        </button>
                                    ))}
                                </div>
                            ) : (
                                <div />
                            )}

                            <div className="blog-search-box">
                                <SearchIcon />
                                <input
                                    type="search"
                                    value={searchQuery}
                                    onChange={(e) => this.setState({ searchQuery: e.target.value })}
                                    placeholder="Search articles..."
                                    aria-label="Search articles"
                                />
                            </div>
                        </div>
                    )}

                    {validEntries.length === 0 ? (
                        <div className="blog-empty-state">
                            <h3>No published posts yet</h3>
                            <p>Fresh articles and engineering notes will appear here once published.</p>
                        </div>
                    ) : filteredEntries.length === 0 ? (
                        <div className="blog-empty-state">
                            <h3>No matching articles</h3>
                            <p>Try a different keyword or clear the active topic filter.</p>
                            <button
                                type="button"
                                className="blog-filter-pill is-active"
                                onClick={() => this.setState({ selectedTag: 'All', searchQuery: '' })}
                            >
                                Reset filters
                            </button>
                        </div>
                    ) : (
                        <>
                            {featuredEntry && this.renderFeaturedPost(featuredEntry, 0)}
                            {gridEntries.length > 0 && (
                                <div className="blog-grid">
                                    {gridEntries.map((entry, idx) =>
                                        this.renderPostCard(entry, idx + (featuredEntry ? 1 : 0))
                                    )}
                                </div>
                            )}
                        </>
                    )}
                </BasePage>
            </BaseLayout>
        );
    }
}

export default Blog;

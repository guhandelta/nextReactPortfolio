import React from 'react';
import Link from 'next/link';
import BaseLayout from '../../components/layouts/BaseLayout';
import BasePage from '../../components/BasePage';
import { getBlogBySlug, getBlogComments } from '../../actions';
import { sanitizeHtml } from '../../helpers/utils';
import {
    formatBlogDate,
    estimateReadingTime,
    getAuthorInitials,
    resolveBlogCoverImage,
} from '../../helpers/blogUtils';
import { isAdminUser } from '../../helpers/authUtils';
import ImageLightbox from '../../components/blog/ImageLightbox';
import BlogComments from '../../components/blog/BlogComments';

const ArrowLeftIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <line x1="19" y1="12" x2="5" y2="12" />
        <polyline points="12 19 5 12 12 5" />
    </svg>
);

const LinkIcon = () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
        <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </svg>
);

const CheckIcon = () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <polyline points="20 6 9 17 4 12" />
    </svg>
);

class BlogDetail extends React.Component {
    static async getInitialProps({ query }) {
        const slug = query?.slug;
        let entry = null;
        let comments = [];
        if (slug) {
            const [blogRes, commentsRes] = await Promise.allSettled([
                getBlogBySlug(slug),
                getBlogComments(slug),
            ]);
            if (blogRes.status === 'fulfilled') {
                entry = blogRes.value;
            } else {
                console.error(blogRes.reason);
            }
            if (commentsRes.status === 'fulfilled' && Array.isArray(commentsRes.value)) {
                comments = commentsRes.value;
            }
        }
        return { entry, comments };
    }

    constructor(props) {
        super(props);
        this.state = {
            scrollProgress: 0,
            copied: false,
            lightboxImages: [],
            lightboxIndex: -1,
        };
        this.articleRef = React.createRef();
        this.handleScroll = this.handleScroll.bind(this);
        this.handleCopyLink = this.handleCopyLink.bind(this);
        this.handleArticleImageClick = this.handleArticleImageClick.bind(this);
        this.handleCloseLightbox = this.handleCloseLightbox.bind(this);
        this.handleNavigateLightbox = this.handleNavigateLightbox.bind(this);
        this.copyTimer = null;
    }

    componentDidMount() {
        window.addEventListener('scroll', this.handleScroll, { passive: true });
        this.handleScroll();
    }

    componentWillUnmount() {
        window.removeEventListener('scroll', this.handleScroll);
        if (this.copyTimer) {
            clearTimeout(this.copyTimer);
        }
    }

    handleScroll() {
        const scrollTop = window.scrollY || document.documentElement.scrollTop;
        const docHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
        const progress = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
        if (Math.abs(progress - this.state.scrollProgress) >= 0.5) {
            this.setState({ scrollProgress: progress });
        }
    }

    handleCopyLink() {
        if (typeof window === 'undefined' || !navigator.clipboard) return;
        navigator.clipboard
            .writeText(window.location.href)
            .then(() => {
                this.setState({ copied: true });
                if (this.copyTimer) clearTimeout(this.copyTimer);
                this.copyTimer = setTimeout(() => this.setState({ copied: false }), 2200);
            })
            .catch(() => {});
    }

    openLightboxForImg(imgEl) {
        if (!imgEl || !this.articleRef.current) return;
        const imgNodes = Array.from(this.articleRef.current.querySelectorAll('img')).filter(
            (node) => Boolean(node.getAttribute('src'))
        );
        const clickedIndex = imgNodes.indexOf(imgEl);
        if (clickedIndex === -1) return;

        const images = imgNodes.map((node) => {
            const figure = node.closest('figure');
            const figcaption = figure ? figure.querySelector('figcaption') : null;
            return {
                src: node.currentSrc || node.getAttribute('src'),
                alt: node.getAttribute('alt') || '',
                caption: figcaption ? figcaption.textContent.trim() : '',
            };
        });

        this.setState({
            lightboxImages: images,
            lightboxIndex: clickedIndex,
        });
    }

    handleArticleImageClick(event) {
        const target = event.target;
        if (!target || target.tagName !== 'IMG') return;
        if (target.closest('a')) return;
        this.openLightboxForImg(target);
    }

    handleCloseLightbox() {
        this.setState({ lightboxIndex: -1 });
    }

    handleNavigateLightbox(nextIndex) {
        this.setState({ lightboxIndex: nextIndex });
    }

    render() {
        const { entry } = this.props;
        const { scrollProgress, copied, lightboxImages, lightboxIndex } = this.state;

        if (!entry || !entry.blog) {
            return (
                <BaseLayout {...this.props.auth}>
                    <BasePage className="blog-page">
                        <div className="blog-empty-state">
                            <h3>Post not found</h3>
                            <p>We could not find this article. It may have been moved or unpublished.</p>
                            <Link href="/blog" className="blog-back-link mb-0">
                                <ArrowLeftIcon /> Back to all articles
                            </Link>
                        </div>
                    </BasePage>
                </BaseLayout>
            );
        }

        const { blog, author } = entry;
        const isAdmin = Boolean(this.props.auth?.isAuthenticated && isAdminUser(this.props.auth?.user));
        const authorName = author?.name || 'Author';
        const formattedDate = formatBlogDate(blog.createdAt);
        const readingTime = estimateReadingTime(blog.content);
        const metaParts = [formattedDate, readingTime].filter(Boolean);
        const coverImage = resolveBlogCoverImage(blog);

        return (
            <BaseLayout {...this.props.auth}>
                <div className="blog-reading-progress" aria-hidden="true">
                    <div
                        className="blog-reading-progress-bar"
                        style={{ width: `${scrollProgress}%` }}
                    />
                </div>
                <BasePage className="blog-page">
                    <article
                        className="blog-article-shell"
                        ref={this.articleRef}
                        onClick={this.handleArticleImageClick}
                    >
                        <Link href="/blog" className="blog-back-link">
                            <ArrowLeftIcon /> All Articles
                        </Link>

                        <header className="blog-article-header">
                            {Array.isArray(blog.tags) && blog.tags.length > 0 && (
                                <div className="blog-tags">
                                    {blog.tags.map((tag, idx) => (
                                        <span key={idx} className="blog-tag-chip">
                                            {tag}
                                        </span>
                                    ))}
                                </div>
                            )}

                            <h1 className="blog-article-title">{blog.title}</h1>

                            {blog.subTitle && (
                                <p className="blog-article-subtitle">{blog.subTitle}</p>
                            )}

                            <div className="blog-article-meta-bar">
                                <div className="blog-author">
                                    <span className="blog-author-avatar" aria-hidden="true">
                                        {getAuthorInitials(authorName)}
                                    </span>
                                    <div className="blog-author-info">
                                        <span className="blog-author-name">{authorName}</span>
                                        {metaParts.length > 0 && (
                                            <span className="blog-author-meta">
                                                {metaParts.join(' · ')}
                                            </span>
                                        )}
                                    </div>
                                </div>

                                <div className="d-flex align-items-center gap-2">
                                    {isAdmin && blog.id && (
                                        <Link
                                            href={`/blogs/${blog.id}/edit`}
                                            className="blog-copy-btn"
                                        >
                                            Edit post
                                        </Link>
                                    )}
                                    <button
                                        type="button"
                                        onClick={this.handleCopyLink}
                                        className={`blog-copy-btn ${copied ? 'is-copied' : ''}`}
                                    >
                                        {copied ? (
                                            <>
                                                <CheckIcon /> Link copied
                                            </>
                                        ) : (
                                            <>
                                                <LinkIcon /> Copy link
                                            </>
                                        )}
                                    </button>
                                </div>
                            </div>
                        </header>

                        {coverImage && (
                            <figure className="blog-article-cover">
                                <img
                                    src={coverImage}
                                    alt={blog.title || 'Article cover'}
                                    decoding="async"
                                />
                            </figure>
                        )}

                        <div className="blog-article-card">
                            <div
                                className="blog-prose"
                                dangerouslySetInnerHTML={{ __html: sanitizeHtml(blog.content) }}
                            />
                        </div>

                        {blog.slug && (
                            <BlogComments
                                slug={blog.slug}
                                initialComments={this.props.comments}
                                auth={this.props.auth}
                            />
                        )}

                        <footer className="blog-article-footer">
                            <Link href="/blog" className="blog-back-link mb-0">
                                <ArrowLeftIcon /> Back to all articles
                            </Link>
                            <button
                                type="button"
                                className="blog-top-btn"
                                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                            >
                                &uarr; Back to top
                            </button>
                        </footer>
                    </article>
                </BasePage>

                <ImageLightbox
                    images={lightboxImages}
                    activeIndex={lightboxIndex}
                    onClose={this.handleCloseLightbox}
                    onNavigate={this.handleNavigateLightbox}
                />
            </BaseLayout>
        );
    }
}

export default BlogDetail;

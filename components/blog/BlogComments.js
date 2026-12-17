import React from 'react';
import auth0 from '../../services/auth0';
import { createBlogComment, deleteBlogComment } from '../../actions';
import { formatBlogDate, getAuthorInitials } from '../../helpers/blogUtils';
import { isAdminUser } from '../../helpers/authUtils';
import { isSafeHttpUrl } from '../../helpers/utils';

const MAX_COMMENT_LENGTH = 2000;

/**
 * Reader discussion section for `/blog/[slug]`.
 *
 * - Public visitors can read all comments and are prompted to sign in (via Auth0
 *   email/password or OAuth) to join the discussion.
 * - Any signed-in user can post plain-text comments (rate-limited server-side).
 * - Comment authors can delete their own comments; site admins can moderate/delete any comment.
 */
class BlogComments extends React.Component {
    constructor(props) {
        super(props);
        this.state = {
            comments: Array.isArray(props.initialComments) ? props.initialComments : [],
            content: '',
            submitting: false,
            deletingId: null,
            error: null,
        };
        this.handleSubmit = this.handleSubmit.bind(this);
        this.handleDelete = this.handleDelete.bind(this);
    }

    async handleSubmit(e) {
        e.preventDefault();
        const trimmed = this.state.content.trim();
        if (trimmed.length < 2) {
            this.setState({ error: 'Comment must be at least 2 characters.' });
            return;
        }
        if (trimmed.length > MAX_COMMENT_LENGTH) {
            this.setState({ error: `Comment must be ${MAX_COMMENT_LENGTH} characters or fewer.` });
            return;
        }

        const user = this.props.auth?.user || {};
        const authorName =
            user.name ||
            user.nickname ||
            (typeof user.email === 'string' && user.email.includes('@')
                ? user.email.split('@')[0]
                : undefined);
        const authorPicture = isSafeHttpUrl(user.picture) ? user.picture : undefined;

        this.setState({ submitting: true, error: null });
        try {
            const created = await createBlogComment(this.props.slug, {
                content: trimmed,
                ...(authorName ? { authorName } : {}),
                ...(authorPicture ? { authorPicture } : {}),
            });
            this.setState((prev) => ({
                comments: [...prev.comments, created],
                content: '',
                submitting: false,
            }));
        } catch (err) {
            this.setState({
                submitting: false,
                error: err?.message || 'Failed to post comment.',
            });
        }
    }

    async handleDelete(comment) {
        const confirmed = window.confirm('Delete this comment?');
        if (!confirmed) return;

        this.setState({ deletingId: comment.id, error: null });
        try {
            await deleteBlogComment(comment.id);
            this.setState((prev) => ({
                comments: prev.comments.filter((item) => item.id !== comment.id),
                deletingId: null,
            }));
        } catch (err) {
            this.setState({
                deletingId: null,
                error: err?.message || 'Failed to delete comment.',
            });
        }
    }

    render() {
        const { auth } = this.props;
        const { comments, content, submitting, deletingId, error } = this.state;
        const isAuthenticated = Boolean(auth?.isAuthenticated);
        const currentUser = auth?.user || null;
        const isAdmin = isAdminUser(currentUser);

        return (
            <section className="blog-comments" aria-label="Discussion">
                <div className="blog-comments-header">
                    <h2>Discussion ({comments.length})</h2>
                    <p>Questions, feedback, or takeaways? Share them below.</p>
                </div>

                {isAuthenticated ? (
                    <form onSubmit={this.handleSubmit} className="blog-comment-form" noValidate>
                        <label htmlFor="blog-comment-input" className="blog-comment-label">
                            Commenting as{' '}
                            <strong>
                                {currentUser?.name || currentUser?.nickname || currentUser?.email || 'Reader'}
                            </strong>
                        </label>
                        <textarea
                            id="blog-comment-input"
                            rows="3"
                            maxLength={MAX_COMMENT_LENGTH}
                            value={content}
                            onChange={(e) => this.setState({ content: e.target.value, error: null })}
                            placeholder="Write a thoughtful comment..."
                            className="blog-comment-textarea"
                        />
                        <div className="blog-comment-form-footer">
                            <span className="blog-comment-counter">
                                {content.length}/{MAX_COMMENT_LENGTH}
                            </span>
                            <button
                                type="submit"
                                disabled={submitting}
                                className="blog-comment-submit"
                            >
                                {submitting ? 'Posting...' : 'Post Comment'}
                            </button>
                        </div>
                    </form>
                ) : (
                    <div className="blog-comment-signin">
                        <p>
                            Sign in with your email &amp; password or OAuth account to leave a
                            comment.
                        </p>
                        <button
                            type="button"
                            onClick={auth0.login}
                            className="blog-comment-submit"
                        >
                            Sign In to Comment
                        </button>
                    </div>
                )}

                {error && (
                    <div className="alert alert-danger mt-3 mb-0" role="alert">
                        {error}
                    </div>
                )}

                {comments.length === 0 ? (
                    <p className="blog-comments-empty">
                        No comments yet. Be the first to start the conversation!
                    </p>
                ) : (
                    <div className="blog-comments-list">
                        {comments.map((comment) => {
                            const canDelete =
                                isAuthenticated &&
                                (isAdmin || (currentUser?.sub && comment.userId === currentUser.sub));
                            const hasAvatar = isSafeHttpUrl(comment.authorPicture);
                            return (
                                <article key={comment.id} className="blog-comment-item">
                                    <div className="blog-comment-top">
                                        <div className="blog-author">
                                            {hasAvatar ? (
                                                <img
                                                    src={comment.authorPicture}
                                                    alt={comment.authorName}
                                                    className="blog-comment-avatar-img"
                                                />
                                            ) : (
                                                <span
                                                    className="blog-author-avatar"
                                                    aria-hidden="true"
                                                >
                                                    {getAuthorInitials(comment.authorName)}
                                                </span>
                                            )}
                                            <div className="blog-author-info">
                                                <span className="blog-author-name">
                                                    {comment.authorName}
                                                </span>
                                                <span className="blog-author-meta">
                                                    {formatBlogDate(comment.createdAt)}
                                                </span>
                                            </div>
                                        </div>

                                        {canDelete && (
                                            <button
                                                type="button"
                                                disabled={deletingId === comment.id}
                                                onClick={() => this.handleDelete(comment)}
                                                className="admin-inline-btn is-danger"
                                            >
                                                {deletingId === comment.id
                                                    ? 'Deleting...'
                                                    : 'Delete'}
                                            </button>
                                        )}
                                    </div>
                                    <p className="blog-comment-body">{comment.content}</p>
                                </article>
                            );
                        })}
                    </div>
                )}
            </section>
        );
    }
}

export default BlogComments;

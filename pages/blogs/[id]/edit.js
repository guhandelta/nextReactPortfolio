import React from 'react';
import Link from 'next/link';
import Router from 'next/router';
import BaseLayout from '../../../components/layouts/BaseLayout';
import BasePage from '../../../components/BasePage';
import withAuth from '../../../components/hoc/withAuth';
import BlogEditorForm, { blogToFormValues } from '../../../components/blog/BlogEditorForm';
import { getUserBlogs, updateBlog } from '../../../actions';

/**
 * Admin blog edit page (`/blogs/[id]/edit`, gated by `withAuth('admin')`).
 *
 * Note: Hydrates the target post from `GET /api/v1/blogs/me` rather than public
 * `GET /api/v1/blogs/:id` because the public endpoint intentionally filters out drafts.
 */
class BlogEdit extends React.Component {
    static async getInitialProps({ query, req }) {
        let blog = null;
        if (query?.id) {
            try {
                // Fetch from /blogs/me so both drafts and published posts are editable
                const mine = await getUserBlogs(req);
                if (Array.isArray(mine)) {
                    blog = mine.find((item) => item.id === query.id) || null;
                }
            } catch (err) {
                console.error(err);
            }
        }
        return { blog };
    }

    constructor(props) {
        super(props);
        this.state = {
            submitting: false,
            error: null,
        };
        this.handleUpdate = this.handleUpdate.bind(this);
    }

    async handleUpdate(payload) {
        const { blog } = this.props;
        if (!blog?.id) return;

        this.setState({ submitting: true, error: null });
        try {
            const updated = await updateBlog(blog.id, payload);
            this.setState({ submitting: false });
            if (updated?.status === 'published' && updated?.slug) {
                Router.push(`/blog/${updated.slug}`);
            } else {
                Router.push('/blogs/dashboard');
            }
        } catch (err) {
            this.setState({
                submitting: false,
                error: err?.message || 'Failed to update blog post.',
            });
        }
    }

    render() {
        const { blog } = this.props;
        const { submitting, error } = this.state;

        return (
            <BaseLayout {...this.props.auth}>
                <BasePage className="admin-page">
                    <div className="admin-shell">
                        <div className="admin-top-bar">
                            <Link href="/blogs/dashboard" className="admin-back-link">
                                &larr; Back to Blog Dashboard
                            </Link>
                        </div>

                        {!blog ? (
                            <div className="admin-empty-card">
                                <h2>Blog Post Not Found</h2>
                                <p>
                                    We couldn&apos;t load this blog post. Make sure you are signed
                                    in as the post owner.
                                </p>
                                <Link href="/blogs/dashboard" className="admin-btn-primary">
                                    Return to Dashboard
                                </Link>
                            </div>
                        ) : (
                            <>
                                <header className="admin-header">
                                    <h1>Edit Post</h1>
                                    <p>{blog.title}</p>
                                </header>
                                <BlogEditorForm
                                    initialValues={blogToFormValues(blog)}
                                    allowSlugEdit={true}
                                    submitting={submitting}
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

export default withAuth('admin')(BlogEdit);

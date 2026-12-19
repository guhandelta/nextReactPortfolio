import React from 'react';
import Link from 'next/link';
import Router from 'next/router';
import BaseLayout from '../../components/layouts/BaseLayout';
import BasePage from '../../components/BasePage';
import withAuth from '../../components/hoc/withAuth';
import BlogEditorForm from '../../components/blog/BlogEditorForm';
import { createBlog } from '../../actions';

/**
 * Admin blog creation page (`/admin/create-blog`, gated by `withAuth('admin')`).
 * Submits to `POST /api/v1/blogs` and navigates to the live post if published,
 * or back to `/admin` if saved as a draft.
 */
class BlogNew extends React.Component {
    constructor(props) {
        super(props);
        this.state = {
            submitting: false,
            error: null,
        };
        this.handleCreate = this.handleCreate.bind(this);
    }

    async handleCreate(payload) {
        this.setState({ submitting: true, error: null });
        try {
            const created = await createBlog(payload);
            this.setState({ submitting: false });
            if (created?.status === 'published' && created?.slug) {
                Router.push(`/blog/${created.slug}`);
            } else {
                Router.push('/admin');
            }
        } catch (err) {
            this.setState({
                submitting: false,
                error: err?.message || 'Failed to create blog post.',
            });
        }
    }

    render() {
        const { submitting, error } = this.state;
        return (
            <BaseLayout {...this.props.auth}>
                <BasePage className="admin-page">
                    <div className="admin-shell">
                        <div className="admin-top-bar">
                            <Link href="/admin" className="admin-back-link">
                                &larr; Back to Admin Dashboard
                            </Link>
                        </div>
                        <header className="admin-header">
                            <span className="admin-eyebrow">Admin Studio</span>
                            <h1>Write New Blog Post</h1>
                            <p>Save as a private draft or publish immediately to `/blog`.</p>
                        </header>
                        <BlogEditorForm
                            submitting={submitting}
                            error={error}
                            onSubmit={this.handleCreate}
                            submitLabel="Create Post"
                        />
                    </div>
                </BasePage>
            </BaseLayout>
        );
    }
}

export default withAuth('admin')(BlogNew);

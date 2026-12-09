import React from 'react';
import Link from 'next/link';
import BaseLayout from '../../components/layouts/BaseLayout';
import BasePage from '../../components/BasePage';
import { getBlogBySlug } from '../../actions';
import { sanitizeHtml } from '../../helpers/utils';

class BlogDetail extends React.Component {
    static async getInitialProps({ query }) {
        const slug = query?.slug;
        let entry = null;
        if (slug) {
            try {
                entry = await getBlogBySlug(slug);
            } catch (err) {
                console.error(err);
            }
        }
        return { entry };
    }

    render() {
        const { entry } = this.props;

        if (!entry || !entry.blog) {
            return (
                <BaseLayout {...this.props.auth}>
                    <BasePage className="blog-page" title="Post Not Found">
                        <p>We could not find this blog post.</p>
                        <Link href="/blog">&larr; Back to Blog</Link>
                    </BasePage>
                </BaseLayout>
            );
        }

        const { blog, author } = entry;

        return (
            <BaseLayout {...this.props.auth}>
                <BasePage className="blog-page" title={blog.title}>
                    <p className="lead">{blog.subTitle}</p>
                    <p className="text-muted">
                        {author?.name ? `By ${author.name}` : ''}
                        {blog.createdAt ? ` · ${blog.createdAt.slice(0, 10)}` : ''}
                        {Array.isArray(blog.tags) && blog.tags.length > 0
                            ? ` · ${blog.tags.join(', ')}`
                            : ''}
                    </p>
                    <hr />
                    <div
                        dangerouslySetInnerHTML={{ __html: sanitizeHtml(blog.content) }}
                    />
                    <p className="mt-4">
                        <Link href="/blog">&larr; Back to Blog</Link>
                    </p>
                </BasePage>
            </BaseLayout>
        );
    }
}

export default BlogDetail;

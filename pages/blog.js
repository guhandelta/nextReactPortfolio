import React from 'react';
import Link from 'next/link';
import BaseLayout from '../components/layouts/BaseLayout';
import BasePage from '../components/BasePage';
import { getBlogs } from '../actions';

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

    render() {
        const { blogs } = this.props;

        return (
            <BaseLayout {...this.props.auth}>
                <BasePage className="blog-page" title="Blog">
                    {!blogs || blogs.length === 0 ? (
                        <p>No published blog posts yet.</p>
                    ) : (
                        blogs.map((entry, idx) => {
                            const { blog, author } = entry;
                            if (!blog) return null;
                            return (
                                <div key={blog.id || idx} className="mb-4 pb-3 border-bottom">
                                    <h3>
                                        {blog.slug ? (
                                            <Link href={`/blog/${blog.slug}`}>{blog.title}</Link>
                                        ) : (
                                            blog.title
                                        )}
                                    </h3>
                                    <p>{blog.subTitle}</p>
                                    <small className="text-muted">
                                        {author?.name ? `By ${author.name}` : ''}
                                        {blog.createdAt ? ` · ${blog.createdAt.slice(0, 10)}` : ''}
                                        {Array.isArray(blog.tags) && blog.tags.length > 0
                                            ? ` · ${blog.tags.join(', ')}`
                                            : ''}
                                    </small>
                                </div>
                            );
                        })
                    )}
                </BasePage>
            </BaseLayout>
        );
    }
}

export default Blog;

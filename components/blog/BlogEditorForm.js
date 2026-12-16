import React from 'react';
import { Alert, Button, FormGroup, Input, Label, Row, Col } from 'reactstrap';
import { sanitizeHtml } from '../../helpers/utils';

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const SNIPPETS = [
    { label: 'H2', html: '\n<h2>Section Heading</h2>\n' },
    { label: 'Paragraph', html: '\n<p>Write your paragraph here.</p>\n' },
    { label: 'List', html: '\n<ul>\n  <li><strong>Point:</strong> Details here.</li>\n</ul>\n' },
    { label: 'Quote', html: '\n<blockquote>Key takeaway worth remembering.</blockquote>\n' },
    { label: 'Code', html: '\n<pre><code>// Code snippet\n</code></pre>\n' },
    {
        label: 'Figure',
        html: '\n<figure>\n  <img src="/images/blog/your-image.jpg" alt="Describe the image" />\n  <figcaption>Caption describing the visual.</figcaption>\n</figure>\n',
    },
];

/**
 * Maps an API `Blog` record (or `null` for create mode) into `BlogEditorForm` state values.
 *
 * @param {Record<string, any> | null} blog
 */
export function blogToFormValues(blog) {
    if (!blog) {
        return {
            title: '',
            subTitle: '',
            slug: '',
            tagsText: '',
            status: 'draft',
            content: '<p></p>',
        };
    }

    return {
        title: blog.title || '',
        subTitle: blog.subTitle || '',
        slug: blog.slug || '',
        tagsText: Array.isArray(blog.tags) ? blog.tags.join(', ') : '',
        status: blog.status === 'published' ? 'published' : 'draft',
        content: blog.content || '',
    };
}

/**
 * Normalizes editor values into a payload matching `createBlogSchema` / `updateBlogSchema`
 * in `NextJS-React-Portfolio-API/src/routes/blogs.ts` (max 10 tags).
 *
 * @param {Record<string, any>} values
 * @param {{ includeSlug?: boolean }} [options] - Include `slug` only on PATCH (edit) requests.
 */
export function buildBlogPayload(values, { includeSlug = false } = {}) {
    const tags = (values.tagsText || '')
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 10);

    const payload = {
        title: values.title.trim(),
        subTitle: values.subTitle.trim(),
        content: values.content.trim(),
        tags,
        status: values.status === 'published' ? 'published' : 'draft',
    };

    if (includeSlug && values.slug && values.slug.trim()) {
        payload.slug = values.slug.trim().toLowerCase();
    }

    return payload;
}

/**
 * Reusable Blog Create/Edit form with Write HTML and sanitized Live Preview tabs,
 * quick HTML snippet insertion, and client-side validation mirroring the Workers Zod schema.
 */
class BlogEditorForm extends React.Component {
    constructor(props) {
        super(props);
        this.state = {
            values: props.initialValues || blogToFormValues(null),
            errors: {},
            activeTab: 'write',
        };
        this.handleChange = this.handleChange.bind(this);
        this.handleInsertSnippet = this.handleInsertSnippet.bind(this);
        this.handleSubmit = this.handleSubmit.bind(this);
    }

    handleChange(field, value) {
        this.setState((prev) => ({
            values: { ...prev.values, [field]: value },
            errors: { ...prev.errors, [field]: undefined },
        }));
    }

    handleInsertSnippet(snippetHtml) {
        this.setState((prev) => ({
            values: {
                ...prev.values,
                content: `${prev.values.content || ''}${snippetHtml}`,
            },
            activeTab: 'write',
        }));
    }

    validate(values) {
        const errors = {};
        const title = (values.title || '').trim();
        const subTitle = (values.subTitle || '').trim();
        const content = (values.content || '').trim();
        const slug = (values.slug || '').trim();

        if (!title) errors.title = 'Title is required';
        else if (title.length > 128) errors.title = 'Title must be 128 characters or fewer';

        if (!subTitle) errors.subTitle = 'Subtitle is required';
        else if (subTitle.length > 128) errors.subTitle = 'Subtitle must be 128 characters or fewer';

        if (!content) errors.content = 'Content is required';

        if (this.props.allowSlugEdit && slug) {
            if (slug.length > 160) {
                errors.slug = 'Slug must be 160 characters or fewer';
            } else if (!SLUG_REGEX.test(slug)) {
                errors.slug = 'Slug must be lowercase letters, numbers, and hyphens only';
            }
        }

        const tags = (values.tagsText || '')
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean);
        if (tags.length > 10) {
            errors.tagsText = 'Maximum 10 tags allowed';
        } else if (tags.some((t) => t.length > 32)) {
            errors.tagsText = 'Each tag must be 32 characters or fewer';
        }

        return errors;
    }

    handleSubmit(e) {
        e.preventDefault();
        const errors = this.validate(this.state.values);
        if (Object.keys(errors).length > 0) {
            this.setState({ errors });
            return;
        }
        const payload = buildBlogPayload(this.state.values, {
            includeSlug: Boolean(this.props.allowSlugEdit),
        });
        this.props.onSubmit(payload);
    }

    render() {
        const { values, errors, activeTab } = this.state;
        const {
            submitting = false,
            error,
            allowSlugEdit = false,
            submitLabel = 'Save Post',
        } = this.props;

        return (
            <form onSubmit={this.handleSubmit} className="admin-form-card" noValidate>
                <FormGroup>
                    <Label for="blog-title">Title *</Label>
                    <Input
                        id="blog-title"
                        type="text"
                        value={values.title}
                        onChange={(e) => this.handleChange('title', e.target.value)}
                        placeholder="e.g. Server-First Rendering & Edge Computing"
                        maxLength={128}
                    />
                    {errors.title && <div className="error">{errors.title}</div>}
                </FormGroup>

                <FormGroup>
                    <Label for="blog-subtitle">Subtitle *</Label>
                    <Input
                        id="blog-subtitle"
                        type="text"
                        value={values.subTitle}
                        onChange={(e) => this.handleChange('subTitle', e.target.value)}
                        placeholder="A crisp 1-sentence summary shown on cards and headers"
                        maxLength={128}
                    />
                    {errors.subTitle && <div className="error">{errors.subTitle}</div>}
                </FormGroup>

                <Row>
                    <Col md={allowSlugEdit ? '4' : '8'}>
                        <FormGroup>
                            <Label for="blog-tags">Tags (comma-separated)</Label>
                            <Input
                                id="blog-tags"
                                type="text"
                                value={values.tagsText}
                                onChange={(e) => this.handleChange('tagsText', e.target.value)}
                                placeholder="architecture, nextjs, performance"
                            />
                            {errors.tagsText && <div className="error">{errors.tagsText}</div>}
                        </FormGroup>
                    </Col>

                    {allowSlugEdit && (
                        <Col md="4">
                            <FormGroup>
                                <Label for="blog-slug">URL Slug</Label>
                                <Input
                                    id="blog-slug"
                                    type="text"
                                    value={values.slug}
                                    onChange={(e) => this.handleChange('slug', e.target.value)}
                                    placeholder="auto-generated-when-published"
                                />
                                {errors.slug && <div className="error">{errors.slug}</div>}
                            </FormGroup>
                        </Col>
                    )}

                    <Col md="4">
                        <FormGroup>
                            <Label for="blog-status">Status</Label>
                            <Input
                                id="blog-status"
                                type="select"
                                value={values.status}
                                onChange={(e) => this.handleChange('status', e.target.value)}
                            >
                                <option value="draft">Draft (hidden from public)</option>
                                <option value="published">Published (live on /blog)</option>
                            </Input>
                        </FormGroup>
                    </Col>
                </Row>

                <div className="admin-editor-toolbar">
                    <div className="admin-editor-tabs" role="tablist">
                        <button
                            type="button"
                            role="tab"
                            aria-selected={activeTab === 'write'}
                            className={`admin-tab-btn ${activeTab === 'write' ? 'is-active' : ''}`}
                            onClick={() => this.setState({ activeTab: 'write' })}
                        >
                            Write HTML
                        </button>
                        <button
                            type="button"
                            role="tab"
                            aria-selected={activeTab === 'preview'}
                            className={`admin-tab-btn ${activeTab === 'preview' ? 'is-active' : ''}`}
                            onClick={() => this.setState({ activeTab: 'preview' })}
                        >
                            Live Preview
                        </button>
                    </div>

                    {activeTab === 'write' && (
                        <div className="admin-snippet-bar">
                            {SNIPPETS.map((snippet) => (
                                <button
                                    key={snippet.label}
                                    type="button"
                                    className="admin-snippet-btn"
                                    onClick={() => this.handleInsertSnippet(snippet.html)}
                                >
                                    + {snippet.label}
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                {activeTab === 'write' ? (
                    <FormGroup>
                        <Label for="blog-content" className="visually-hidden">
                            Content *
                        </Label>
                        <Input
                            id="blog-content"
                            type="textarea"
                            rows="14"
                            className="admin-code-textarea"
                            value={values.content}
                            onChange={(e) => this.handleChange('content', e.target.value)}
                            placeholder="<p>Write your article content in HTML...</p>"
                        />
                        {errors.content && <div className="error">{errors.content}</div>}
                    </FormGroup>
                ) : (
                    <div className="admin-preview-pane">
                        <div
                            className="blog-prose"
                            dangerouslySetInnerHTML={{ __html: sanitizeHtml(values.content) }}
                        />
                    </div>
                )}

                {error && (
                    <Alert color="danger" className="mt-3">
                        {error}
                    </Alert>
                )}

                <div className="admin-form-actions">
                    <Button size="lg" color="primary" type="submit" disabled={submitting}>
                        {submitting ? 'Saving...' : submitLabel}
                    </Button>
                </div>
            </form>
        );
    }
}

export default BlogEditorForm;

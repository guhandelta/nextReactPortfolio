import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import BlogEditorForm, {
    blogToFormValues,
    buildBlogPayload,
} from '../../components/blog/BlogEditorForm';

describe('components/blog/BlogEditorForm', () => {
    it('maps null and existing blog records into form values and builds payloads', () => {
        const empty = blogToFormValues(null);
        expect(empty.status).toBe('draft');
        expect(empty.content).toBe('<p></p>');

        const mapped = blogToFormValues({
            title: 'Hello',
            subTitle: 'Sub',
            slug: 'hello-world',
            tags: ['ui', 'react'],
            status: 'published',
            content: '<p>Body</p>',
        });
        expect(mapped.tagsText).toBe('ui, react');
        expect(mapped.status).toBe('published');

        const minimal = blogToFormValues({});
        expect(minimal.status).toBe('draft');
        expect(minimal.tagsText).toBe('');

        expect(buildBlogPayload(mapped)).toEqual({
            title: 'Hello',
            subTitle: 'Sub',
            content: '<p>Body</p>',
            tags: ['ui', 'react'],
            status: 'published',
        });

        expect(buildBlogPayload(mapped, { includeSlug: true })).toEqual({
            title: 'Hello',
            subTitle: 'Sub',
            content: '<p>Body</p>',
            tags: ['ui', 'react'],
            status: 'published',
            slug: 'hello-world',
        });

        expect(
            buildBlogPayload({ title: 'A', subTitle: 'B', content: 'C', status: 'draft' })
        ).toEqual({
            title: 'A',
            subTitle: 'B',
            content: 'C',
            tags: [],
            status: 'draft',
        });
    });

    it('validates required fields, lengths, tags, and slug format before submitting', () => {
        const onSubmit = vi.fn();
        render(
            <BlogEditorForm
                allowSlugEdit={true}
                onSubmit={onSubmit}
                error="Save failed"
                submitting={false}
            />
        );

        expect(screen.getByText('Save failed')).toBeInTheDocument();

        // Empty submit
        fireEvent.change(screen.getByLabelText('Content *'), { target: { value: '' } });
        fireEvent.click(screen.getByRole('button', { name: 'Save Post' }));
        expect(screen.getByText('Title is required')).toBeInTheDocument();
        expect(screen.getByText('Subtitle is required')).toBeInTheDocument();
        expect(screen.getByText('Content is required')).toBeInTheDocument();
        expect(onSubmit).not.toHaveBeenCalled();

        // Over-length title/subtitle, bad slug, >10 tags
        fireEvent.change(screen.getByLabelText('Title *'), {
            target: { value: 't'.repeat(130) },
        });
        fireEvent.change(screen.getByLabelText('Subtitle *'), {
            target: { value: 's'.repeat(130) },
        });
        fireEvent.change(screen.getByLabelText('URL Slug'), {
            target: { value: 'Bad Slug!' },
        });
        fireEvent.change(screen.getByLabelText('Tags (comma-separated)'), {
            target: { value: '1,2,3,4,5,6,7,8,9,10,11' },
        });
        fireEvent.change(screen.getByLabelText('Content *'), {
            target: { value: '<p>Ok</p>' },
        });
        fireEvent.click(screen.getByRole('button', { name: 'Save Post' }));

        expect(screen.getByText('Title must be 128 characters or fewer')).toBeInTheDocument();
        expect(screen.getByText('Subtitle must be 128 characters or fewer')).toBeInTheDocument();
        expect(
            screen.getByText('Slug must be lowercase letters, numbers, and hyphens only')
        ).toBeInTheDocument();
        expect(screen.getByText('Maximum 10 tags allowed')).toBeInTheDocument();

        // Over-length slug (>160) & over-length single tag (>32)
        fireEvent.change(screen.getByLabelText('URL Slug'), {
            target: { value: 'a'.repeat(165) },
        });
        fireEvent.change(screen.getByLabelText('Tags (comma-separated)'), {
            target: { value: 'x'.repeat(35) },
        });
        fireEvent.click(screen.getByRole('button', { name: 'Save Post' }));
        expect(screen.getByText('Slug must be 160 characters or fewer')).toBeInTheDocument();
        expect(screen.getByText('Each tag must be 32 characters or fewer')).toBeInTheDocument();
    });

    it('supports snippet insertion, Live Preview sanitization, status toggle, and clean submit', () => {
        const onSubmit = vi.fn();
        const { rerender } = render(
            <BlogEditorForm
                initialValues={{
                    title: 'Valid Post',
                    subTitle: 'Great subtitle',
                    slug: 'valid-post',
                    tagsText: 'nextjs, edge',
                    status: 'draft',
                    content: '',
                }}
                allowSlugEdit={true}
                onSubmit={onSubmit}
            />
        );

        // Insert snippet into empty content
        fireEvent.click(screen.getByRole('button', { name: '+ H2' }));
        expect(screen.getByLabelText('Content *').value).toContain('<h2>Section Heading</h2>');

        // Switch to Live Preview and back to Write HTML
        fireEvent.click(screen.getByRole('tab', { name: 'Live Preview' }));
        expect(screen.getByText('Section Heading')).toBeInTheDocument();
        fireEvent.click(screen.getByRole('tab', { name: 'Write HTML' }));

        // Change status and submit
        fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'published' } });
        fireEvent.click(screen.getByRole('button', { name: 'Save Post' }));

        expect(onSubmit).toHaveBeenCalledWith({
            title: 'Valid Post',
            subTitle: 'Great subtitle',
            slug: 'valid-post',
            tags: ['nextjs', 'edge'],
            status: 'published',
            content: '<h2>Section Heading</h2>',
        });

        // Submitting state disables button and shows "Saving..."
        rerender(<BlogEditorForm submitting={true} onSubmit={onSubmit} />);
        expect(screen.getByRole('button', { name: 'Saving...' })).toBeDisabled();
    });
});

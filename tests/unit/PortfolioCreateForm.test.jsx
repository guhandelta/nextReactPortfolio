import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

// Lightweight PortDate mock so Formik field values can be set deterministically
vi.mock('../../components/form/PortDate', () => ({
    default: ({ label, field, form: { setFieldValue, touched, errors } }) => (
        <div>
            <label htmlFor={`date-${field.name}`}>{label}</label>
            <input
                id={`date-${field.name}`}
                aria-label={label}
                value={
                    field.value instanceof Date
                        ? field.value.toISOString().slice(0, 10)
                        : field.value || ''
                }
                onChange={(e) => {
                    const val = e.target.value;
                    setFieldValue(field.name, val ? new Date(`${val}T12:00:00Z`) : null);
                }}
            />
            {touched[field.name] && errors[field.name] && <div>{errors[field.name]}</div>}
        </div>
    ),
}));

import PortfolioCreateForm, {
    portfolioToFormValues,
    buildPortfolioPayload,
} from '../../components/portfolios/PortfolioCreateForm';

describe('components/portfolios/PortfolioCreateForm', () => {
    it('maps null and populated portfolios into form values', () => {
        const empty = portfolioToFormValues(null);
        expect(empty.title).toBe('');
        expect(empty.highlightsText).toBe('');

        const mapped = portfolioToFormValues({
            title: 'Lead',
            company: 'Acme',
            companyWebsite: 'https://acme.com',
            location: 'Charlotte, NC',
            jobTitle: 'Staff UI',
            summary: 'Short',
            description: 'Long',
            highlights: ['A', 'B'],
            techStack: ['React', 'Next.js'],
            startDate: '2024-01-15',
            endDate: '2025-02-01',
        });
        expect(mapped.highlightsText).toBe('A\nB');
        expect(mapped.techStackText).toBe('React, Next.js');
        expect(mapped.startDate).toBeInstanceOf(Date);
        expect(mapped.endDate).toBeInstanceOf(Date);

        const minimal = portfolioToFormValues({});
        expect(minimal.title).toBe('');
        expect(minimal.startDate).toBe('');
        expect(minimal.endDate).toBe('');
    });

    it('builds normalized API payloads including Date, string, and empty dates', () => {
        const payload = buildPortfolioPayload({
            title: '  Engineer  ',
            company: '  Acme ',
            companyWebsite: ' https://acme.com ',
            location: ' Remote ',
            jobTitle: ' Frontend ',
            summary: '  Summary  ',
            description: ' Details ',
            highlightsText: ' One \n\n Two ',
            techStackText: ' React , , TypeScript ',
            startDate: new Date('2024-03-10T12:00:00Z'),
            endDate: '  2025-01-01  ',
        });

        expect(payload).toEqual({
            title: 'Engineer',
            company: 'Acme',
            companyWebsite: 'https://acme.com',
            location: 'Remote',
            jobTitle: 'Frontend',
            description: 'Details',
            summary: 'Summary',
            highlights: ['One', 'Two'],
            techStack: ['React', 'TypeScript'],
            startDate: '2024-03-10',
            endDate: '2025-01-01',
        });

        const nullish = buildPortfolioPayload({
            title: 'T',
            company: 'C',
            location: 'L',
            jobTitle: 'J',
            description: 'D',
            startDate: '   ',
            endDate: '',
        });
        expect(nullish.summary).toBeNull();
        expect(nullish.startDate).toBeNull();
        expect(nullish.endDate).toBeNull();
        expect(nullish.highlights).toEqual([]);
        expect(nullish.techStack).toEqual([]);
    });

    it('validates required fields, max lengths, website URL, and date order', async () => {
        const onSubmit = vi.fn();
        const { container } = render(
            <PortfolioCreateForm
                onSubmit={onSubmit}
                error="API rejected payload"
                submitLabel="Save Entry"
            />
        );

        expect(screen.getByText('API rejected payload')).toBeInTheDocument();

        // Trigger validation errors with invalid values
        fireEvent.change(container.querySelector('input[name="title"]'), {
            target: { value: 'x'.repeat(130) },
        });
        fireEvent.change(container.querySelector('input[name="company"]'), {
            target: { value: '   ' },
        });
        fireEvent.change(container.querySelector('input[name="companyWebsite"]'), {
            target: { value: 'not-a-url' },
        });
        fireEvent.change(container.querySelector('input[name="summary"]'), {
            target: { value: 's'.repeat(285) },
        });
        fireEvent.change(screen.getByLabelText('Start Date *'), {
            target: { value: '2025-05-01' },
        });
        fireEvent.change(screen.getByLabelText('End Date'), {
            target: { value: '2024-01-01' },
        });

        fireEvent.click(screen.getByRole('button', { name: 'Save Entry' }));

        await waitFor(() => {
            expect(screen.getByText('Field title must be 128 characters or fewer')).toBeInTheDocument();
            expect(screen.getByText('Field company is required')).toBeInTheDocument();
            expect(
                screen.getByText('Company Website must be a valid http(s):// URL')
            ).toBeInTheDocument();
            expect(screen.getByText('Summary must be 280 characters or fewer')).toBeInTheDocument();
            expect(screen.getByText("End Date can't be before Start Date")).toBeInTheDocument();
        });
        expect(onSubmit).not.toHaveBeenCalled();
    });

    it('submits cleanly when valid values are provided', async () => {
        const onSubmit = vi.fn((vals, actions) => {
            actions.setSubmitting(false);
        });
        const initial = portfolioToFormValues({
            title: 'Engineer',
            company: 'Acme',
            companyWebsite: 'https://acme.com',
            location: 'Charlotte, NC',
            jobTitle: 'Sr Engineer',
            summary: 'Short summary',
            description: 'Detailed overview',
            highlights: ['Shipped v2'],
            techStack: ['React'],
            startDate: '2024-01-01',
            endDate: '2025-01-01',
        });

        render(<PortfolioCreateForm initialValues={initial} onSubmit={onSubmit} />);
        fireEvent.click(screen.getByRole('button', { name: 'Create Portfolio' }));

        await waitFor(() => {
            expect(onSubmit).toHaveBeenCalledTimes(1);
        });
    });
});

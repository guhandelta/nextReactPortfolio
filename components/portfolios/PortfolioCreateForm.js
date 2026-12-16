import React from 'react';
import { Formik, Form, Field } from 'formik';
import { Button, Alert, Row, Col } from 'reactstrap';
import moment from 'moment';
import PortInput from '../form/PortInput';
import PortDate from '../form/PortDate';
import { isSafeHttpUrl } from '../../helpers/utils';

const REQUIRED_FIELDS = ['title', 'company', 'location', 'jobTitle', 'description', 'startDate'];
const MAX_LENGTH_128_FIELDS = ['title', 'company', 'companyWebsite'];

/**
 * Formats a `Date` instance or string into a `YYYY-MM-DD` ISO date string for the Workers API.
 * Returns `null` for empty/invalid inputs (matching nullable `endDate` in D1).
 */
function formatDateForApi(value) {
    if (!value) return null;
    if (value instanceof Date && !Number.isNaN(value.getTime())) {
        return value.toISOString().slice(0, 10);
    }
    return String(value).trim() || null;
}

/**
 * Maps an API `Portfolio` record (or `null` for create mode) into Formik form values.
 * Appends `T12:00:00` when hydrating `YYYY-MM-DD` strings into `Date` objects to prevent
 * UTC midnight from shifting dates back by one day in western time zones.
 *
 * @param {Record<string, any> | null} portfolio
 */
export function portfolioToFormValues(portfolio) {
    if (!portfolio) {
        return {
            title: '',
            company: '',
            companyWebsite: '',
            location: '',
            jobTitle: '',
            summary: '',
            description: '',
            highlightsText: '',
            techStackText: '',
            startDate: '',
            endDate: '',
        };
    }

    return {
        title: portfolio.title || '',
        company: portfolio.company || '',
        companyWebsite: portfolio.companyWebsite || '',
        location: portfolio.location || '',
        jobTitle: portfolio.jobTitle || '',
        summary: portfolio.summary || '',
        description: portfolio.description || '',
        highlightsText: Array.isArray(portfolio.highlights) ? portfolio.highlights.join('\n') : '',
        techStackText: Array.isArray(portfolio.techStack) ? portfolio.techStack.join(', ') : '',
        startDate: portfolio.startDate ? new Date(`${portfolio.startDate.slice(0, 10)}T12:00:00`) : '',
        endDate: portfolio.endDate ? new Date(`${portfolio.endDate.slice(0, 10)}T12:00:00`) : '',
    };
}

/**
 * Normalizes Formik form values into a payload matching `createPortfolioSchema` /
 * `updatePortfolioSchema` in `NextJS-React-Portfolio-API/src/routes/portfolios.ts`
 * (caps `highlights` at 15 and `techStack` at 25).
 *
 * @param {Record<string, any>} values
 */
export function buildPortfolioPayload(values) {
    const highlights = (values.highlightsText || '')
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .slice(0, 15);

    const techStack = (values.techStackText || '')
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean)
        .slice(0, 25);

    const trimmedSummary = (values.summary || '').trim();

    return {
        title: values.title.trim(),
        company: values.company.trim(),
        companyWebsite: (values.companyWebsite || '').trim(),
        location: values.location.trim(),
        jobTitle: values.jobTitle.trim(),
        description: values.description.trim(),
        summary: trimmedSummary || null,
        highlights,
        techStack,
        startDate: formatDateForApi(values.startDate),
        endDate: formatDateForApi(values.endDate),
    };
}

const validateInputs = (values) => {
    const errors = {};

    REQUIRED_FIELDS.forEach((key) => {
        const value = values[key];
        const isEmpty = typeof value === 'string' ? !value.trim() : !value;
        if (isEmpty) {
            errors[key] = `Field ${key} is required`;
        }
    });

    MAX_LENGTH_128_FIELDS.forEach((field) => {
        if (typeof values[field] === 'string' && values[field].trim().length > 128) {
            errors[field] = `Field ${field} must be 128 characters or fewer`;
        }
    });

    if (typeof values.summary === 'string' && values.summary.trim().length > 280) {
        errors.summary = 'Summary must be 280 characters or fewer';
    }

    if (
        typeof values.companyWebsite === 'string' &&
        values.companyWebsite.trim() &&
        !isSafeHttpUrl(values.companyWebsite)
    ) {
        errors.companyWebsite = 'Company Website must be a valid http(s):// URL';
    }

    const { startDate, endDate } = values;
    if (startDate && endDate && moment(endDate).isBefore(moment(startDate))) {
        errors.endDate = "End Date can't be before Start Date";
    }

    return errors;
};

/**
 * Shared Create/Edit portfolio form backed by Formik.
 * Pass `initialValues` via `portfolioToFormValues(portfolio)` to pre-populate edit mode.
 */
const PortfolioCreateForm = ({ initialValues, onSubmit, error, submitLabel = 'Create Portfolio' }) => (
    <div className="admin-form-card">
        <Formik
            enableReinitialize
            initialValues={initialValues || portfolioToFormValues(null)}
            validate={validateInputs}
            onSubmit={onSubmit}
        >
            {({ isSubmitting }) => (
                <Form>
                    <Row>
                        <Col md="6">
                            <Field type="text" name="title" label="Title *" component={PortInput} />
                        </Col>
                        <Col md="6">
                            <Field type="text" name="jobTitle" label="Job Title *" component={PortInput} />
                        </Col>
                    </Row>
                    <Row>
                        <Col md="6">
                            <Field type="text" name="company" label="Company *" component={PortInput} />
                        </Col>
                        <Col md="6">
                            <Field
                                type="text"
                                name="companyWebsite"
                                label="Company Website (https://...)"
                                component={PortInput}
                            />
                        </Col>
                    </Row>
                    <Field type="text" name="location" label="Location *" component={PortInput} />
                    <Field
                        type="text"
                        name="summary"
                        label="Short Card Summary (optional, max 280 chars)"
                        component={PortInput}
                    />
                    <Field
                        type="textarea"
                        rows="5"
                        name="description"
                        label="Overview / Description * (separate paragraphs with a blank line)"
                        component={PortInput}
                    />
                    <Field
                        type="textarea"
                        rows="5"
                        name="highlightsText"
                        label="Key Highlights & Outcomes (one bullet per line)"
                        component={PortInput}
                    />
                    <Field
                        type="text"
                        name="techStackText"
                        label="Tech Stack (comma-separated, e.g. React, TypeScript, Next.js)"
                        component={PortInput}
                    />
                    <Row>
                        <Col md="6">
                            <Field name="startDate" label="Start Date *" component={PortDate} />
                        </Col>
                        <Col md="6">
                            <Field
                                name="endDate"
                                canBeDisabled={true}
                                label="End Date"
                                component={PortDate}
                            />
                        </Col>
                    </Row>
                    {error && (
                        <Alert color="danger" className="mt-3">
                            {error}
                        </Alert>
                    )}
                    <div className="admin-form-actions">
                        <Button size="lg" color="primary" type="submit" disabled={isSubmitting}>
                            {isSubmitting ? 'Saving...' : submitLabel}
                        </Button>
                    </div>
                </Form>
            )}
        </Formik>
    </div>
);

export default PortfolioCreateForm;

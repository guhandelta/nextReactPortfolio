import React from 'react';
import { Formik, Form, Field } from 'formik';
import { Button, Alert } from 'reactstrap';
import moment from 'moment';
import PortInput from '../form/PortInput';
import PortDate from '../form/PortDate';

import { isSafeHttpUrl } from '../../helpers/utils';

const OPTIONAL_FIELDS = new Set(['endDate', 'companyWebsite']);
const MAX_LENGTH_128_FIELDS = ['title', 'company', 'companyWebsite'];

const validateInputs = (values) => {
    const errors = {};

    Object.entries(values).forEach(([key, value]) => {
        const isEmpty = typeof value === 'string' ? !value.trim() : !value;
        if (isEmpty && !OPTIONAL_FIELDS.has(key)) {
            errors[key] = `Field ${key} is required`;
        }
    });

    MAX_LENGTH_128_FIELDS.forEach((field) => {
        if (typeof values[field] === 'string' && values[field].trim().length > 128) {
            errors[field] = `Field ${field} must be 128 characters or fewer`;
        }
    });

    if (
        typeof values.companyWebsite === 'string' &&
        values.companyWebsite.trim() &&
        !isSafeHttpUrl(values.companyWebsite)
    ) {
        errors.companyWebsite = 'Company Website must be a valid http(s):// URL';
    }

    const { startDate, endDate } = values;
    if (startDate && endDate && moment(endDate).isBefore(moment(startDate))) {
        errors.endDate = "End Date can't be before Start Date!!!";
    }

    return errors;
};

const INITIAL_VALUES = {
    title: '',
    company: '',
    companyWebsite: '',
    location: '',
    jobTitle: '',
    description: '',
    startDate: '',
    endDate: '',
};

const PortfolioCreateForm = (props) => (
    <div>
        <Formik
            initialValues={INITIAL_VALUES}
            validate={validateInputs}
            onSubmit={props.onSubmit}
        >
            {({ isSubmitting }) => (
                <Form>
                    <Field type="text" name="title" label="Title" component={PortInput} />
                    <Field type="text" name="company" label="Company" component={PortInput} />
                    <Field type="text" name="companyWebsite" label="Company Website" component={PortInput} />
                    <Field type="text" name="location" label="Location" component={PortInput} />
                    <Field type="text" name="jobTitle" label="Job Title" component={PortInput} />
                    <Field type="textarea" name="description" label="Description" component={PortInput} />
                    <Field name="startDate" label="Start Date" component={PortDate} />
                    <Field name="endDate" canBeDisabled={true} label="End Date" component={PortDate} />
                    <br />
                    <br />
                    {props.error && <Alert color="danger">{props.error}</Alert>}
                    <Button size="lg" color="success" type="submit" disabled={isSubmitting}>
                        Create
                    </Button>
                </Form>
            )}
        </Formik>
    </div>
);

export default PortfolioCreateForm;

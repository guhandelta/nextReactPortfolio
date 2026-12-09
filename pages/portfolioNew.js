import React from 'react';
import BaseLayout from '../components/layouts/BaseLayout';
import BasePage from '../components/BasePage';
import withAuth from '../components/hoc/withAuth';
import Router from 'next/router';
import PortfolioCreateForm from '../components/portfolios/PortfolioCreateForm';
import { createPortfolio } from '../actions';
import { Row, Col } from 'reactstrap';

function formatDateForApi(value) {
    if (!value) return null;
    if (value instanceof Date && !Number.isNaN(value.getTime())) {
        return value.toISOString().slice(0, 10);
    }
    return String(value).trim() || null;
}

class PortfolioNew extends React.Component {
    constructor(props) {
        super(props);
        this.state = {
            error: undefined,
        };
        this.savePortfolio = this.savePortfolio.bind(this);
    }

    savePortfolio(portfolioData, { setSubmitting }) {
        setSubmitting(true);

        const payload = {
            title: portfolioData.title,
            company: portfolioData.company,
            companyWebsite: portfolioData.companyWebsite || '',
            location: portfolioData.location,
            jobTitle: portfolioData.jobTitle,
            description: portfolioData.description,
            startDate: formatDateForApi(portfolioData.startDate),
            endDate: formatDateForApi(portfolioData.endDate),
        };

        createPortfolio(payload)
            .then(() => {
                setSubmitting(false);
                this.setState({ error: undefined });
                Router.push('/portfolios');
            })
            .catch((err) => {
                const error = err?.message || err?.error || 'Server Error!';
                setSubmitting(false);
                this.setState({ error });
            });
    }

    render() {
        const { error } = this.state;
        return (
            <BaseLayout {...this.props.auth}>
                <BasePage className="portfolio-create-page" title="Create New Portfolio">
                    <Row>
                        <Col md="6">
                            <PortfolioCreateForm error={error} onSubmit={this.savePortfolio} />
                        </Col>
                    </Row>
                </BasePage>
            </BaseLayout>
        );
    }
}

export default withAuth('admin')(PortfolioNew);

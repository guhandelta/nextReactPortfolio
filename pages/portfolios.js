import React from 'react';
import BaseLayout from '../components/layouts/BaseLayout';
import BasePage from '../components/BasePage';
import Link from 'next/link';
import { Col, Row, Card, CardHeader, CardBody, CardText, CardTitle } from 'reactstrap';
import { getPortfolios } from '../actions';

class Portfolios extends React.Component {
    static async getInitialProps() {
        let portfolios = [];
        let loadError = false;
        try {
            const data = await getPortfolios();
            portfolios = Array.isArray(data) ? data : [];
        } catch (err) {
            console.error(err);
            loadError = true;
        }

        return { portfolios, loadError };
    }

    renderPortfolios(portfolios) {
        if (!Array.isArray(portfolios) || portfolios.length === 0) {
            return null;
        }
        return portfolios.map((portfolio, index) => (
            <Col md="4" key={portfolio.id || index}>
                <Link
                    href={`/portfolio/${portfolio.id}`}
                    style={{ textDecoration: 'none', color: 'inherit' }}
                >
                    <Card className="portfolio-card">
                        <CardHeader className="portfolio-card-header">
                            {portfolio.jobTitle || portfolio.title}
                        </CardHeader>
                        <CardBody>
                            <p className="portfolio-card-city">
                                {portfolio.company}
                                {portfolio.location ? ` · ${portfolio.location}` : ''}
                            </p>
                            <CardTitle className="portfolio-card-title">{portfolio.title}</CardTitle>
                            <CardText className="portfolio-card-text">
                                {portfolio.summary || portfolio.description}
                            </CardText>
                            <div className="readMore"></div>
                        </CardBody>
                    </Card>
                </Link>
            </Col>
        ));
    }

    render() {
        const { portfolios = [], loadError } = this.props;
        return (
            <BaseLayout {...this.props.auth}>
                <BasePage className="portfolio-page" title="Portfolios">
                    {loadError ? (
                        <p>Portfolios are currently unavailable. Please try again later.</p>
                    ) : portfolios.length === 0 ? (
                        <p>No portfolio entries yet.</p>
                    ) : (
                        <Row>{this.renderPortfolios(portfolios)}</Row>
                    )}
                </BasePage>
            </BaseLayout>
        );
    }
}

export default Portfolios;

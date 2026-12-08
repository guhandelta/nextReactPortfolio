import React from 'react'
import BaseLayout from '../components/layouts/BaseLayout';
import BasePage from '../components/BasePage';
import withAuth  from '../components/hoc/withAuth';
// UPGRADE (Next.js 7 -> 16): Replaced `Router` from removed `next-routes` (`../routes`) with built-in `next/router`.
import Router from 'next/router';
import PortfolioCreateForm from '../components/portfolios/PortfolioCreateForm';
import { createPortfolio } from '../actions';
import {  Row, Col } from 'reactstrap';

class PortfolioNew extends React.Component {

    constructor(props){
        super();
        this.state = {
            error : undefined
        }
        this.savePortfolio = this.savePortfolio.bind(this);
    }

    savePortfolio(portfolioData, {setSubmitting}){
        setSubmitting(true);
        createPortfolio(portfolioData)
        .then((portfolio) => {
            setSubmitting(false);
            this.setState({ error: undefined });
            // UPGRADE (Next.js 7 -> 16): Replaced `next-routes` `Router.pushRoute(...)` with built-in `Router.push(...)`.
            Router.push('/portfolios');
        })
        .catch((err) => { 
            // debugger;
            const error = err.message || 'Server Error!'
            setSubmitting(false);
            this.setState({ error: err.message });
            }) 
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
        )  
    }
}
export default withAuth('siteOwner')(PortfolioNew);
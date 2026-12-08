// UPGRADE (Next.js 7 -> 16): Migrated from `pages/portfolio.js` + `next-routes` (`/portfolio/:id`)
// to Next.js built-in file-system dynamic routing (`pages/portfolio/[id].js`).
// Relative import paths were updated from `../` to `../../` to reflect the nested `pages/portfolio/` directory.
import React from 'react';
import BaseLayout from '../../components/layouts/BaseLayout';
import BasePage from '../../components/BasePage';
import { withRouter } from 'next/router';
import axios from 'axios';

class Portfolio extends React.Component {

    static async getInitialProps({ query }) { // Destructuring the context object and extracting the dynamic `[id]` query param
        const portfolioId = query.id;
        let portfolio = {};

        try {
            const response = await axios.get(`https://jsonplaceholder.typicode.com/posts/${portfolioId}`);
            portfolio = response.data;
        } catch (err) {
            console.log(err);
        }

        return { portfolio };
    }

    render() {
        const { portfolio } = this.props;
        return (
            <BaseLayout {...this.props.auth}>
                <BasePage className="portfolio-page">
                    <h1> {portfolio.title} </h1>
                    <p> Body: {portfolio.body} </p>
                    <p> ID: {portfolio.id} </p>
                </BasePage>
            </BaseLayout>
        );
    }
}

export default withRouter(Portfolio);

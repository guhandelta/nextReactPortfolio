import React from 'react';
import BaseLayout from '../components/layouts/BaseLayout';
import BasePage from '../components/BasePage';
import withAuth from '../components/hoc/withAuth';
import { getSecretData } from '../actions';

class Secret extends React.Component {
    static async getInitialProps({ req }) {
        let initialData = [];
        try {
            initialData = await getSecretData(req);
        } catch {
            initialData = [];
        }
        return { initialData };
    }

    state = {
        secretData: [],
    };

    async componentDidMount() {
        try {
            const secretData = await getSecretData();
            this.setState({ secretData: Array.isArray(secretData) ? secretData : [] });
        } catch {
            this.setState({ secretData: [] });
        }
    }

    displaySecretData() {
        const items =
            this.state.secretData.length > 0
                ? this.state.secretData
                : Array.isArray(this.props.initialData)
                    ? this.props.initialData
                    : [];

        if (items.length > 0) {
            return items.map((data, index) => (
                <div key={data.id || index}>
                    <p>{data.title}</p>
                    <p>{data.subTitle || data.description}</p>
                </div>
            ));
        }
        return null;
    }

    render() {
        return (
            <BaseLayout {...this.props.auth}>
                <BasePage>
                    <h1>Welcome to the Hood!!....</h1>
                    <p>This is a Protected Page</p>
                    {this.displaySecretData()}
                </BasePage>
            </BaseLayout>
        );
    }
}

export default withAuth()(Secret);

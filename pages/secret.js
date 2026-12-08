import React from 'react'
import BaseLayout from '../components/layouts/BaseLayout';
import BasePage from '../components/BasePage';

import withAuth from '../components/hoc/withAuth';
import { getSecretData } from '../actions';

class Secret extends React.Component {
    static async getInitialProps({req}){
        // UPGRADE (Next.js 7 -> 16): Catch unauthorized (401) API errors in `getInitialProps` so unauthenticated SSR requests
        // render the `withAuth` fallback message instead of returning HTTP 500.
        let anotherSecretData = [];
        try {
            anotherSecretData = await getSecretData(req);
        } catch (err) {
            anotherSecretData = [];
        }
        return { anotherSecretData };
    }

    state ={
        secretData: []
    }

    async componentDidMount(){ // Making the req for the data, afte the component has been mounted
        const secretData = await getSecretData();
        this.setState({
            secretData // when var name and value are the same, mentioning the name once is good secretData: secretData => secretData
        });
    }

    displaySecretData(){
        const { secretData } = this.state;

        // UPGRADE (Next.js 16 / SWC parser): Fixed malformed duplicate `if (secretData ...)` block inside JSX return
        // that caused a strict syntax error during compilation.
        if(secretData && secretData.length > 0){
            return secretData.map((data, index) => {
                return(
                    <div key={index}>
                        <p> { data.title } </p>
                        <p> { data.description } </p>
                    </div>
                )
            })
        }
        return null;
    }

    render() {
        return (
            <BaseLayout {...this.props.auth}>
                <BasePage>
                    <h1>Welcome to the Hood!!....</h1>
                    <p>This is a Protected Page</p>
                    <h3>{this.props.anotherSecretData}</h3>
                    {this.displaySecretData()}
                </BasePage>
            </BaseLayout>
        )
    }
}

export default withAuth()(Secret);
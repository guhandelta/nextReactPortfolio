import React from 'react';
import BaseLayout from '../components/layouts/BaseLayout';
import BasePage from '../components/BasePage';
import { Row, Col, Card, CardBody, CardTitle, CardText } from 'reactstrap';
import { getProfile } from '../actions';
import { isSafeHttpUrl } from '../helpers/utils';

class About extends React.Component {
    static async getInitialProps() {
        let profile = null;
        try {
            profile = await getProfile();
        } catch (err) {
            console.error(err);
        }
        return { profile };
    }

    render() {
        const { profile } = this.props;

        return (
            <BaseLayout {...this.props.auth}>
                <BasePage
                    className="about-page"
                    title={profile ? profile.name : 'About Me'}
                >
                    {!profile ? (
                        <p>Profile information is currently unavailable.</p>
                    ) : (
                        <div>
                            <h3>{profile.headline}</h3>
                            <p className="lead">{profile.subheadline}</p>
                            <p>{profile.bio}</p>

                            {profile.openTo && (
                                <p>
                                    <strong>Open to:</strong> {profile.openTo}
                                </p>
                            )}

                            {Array.isArray(profile.tracks) && profile.tracks.length > 0 && (
                                <div className="mt-4">
                                    <h4>Focus Areas</h4>
                                    <Row>
                                        {profile.tracks.map((track, idx) => (
                                            <Col md="6" key={idx} className="mb-3">
                                                <Card>
                                                    <CardBody>
                                                        <CardTitle tag="h5">{track.title}</CardTitle>
                                                        <CardText>{track.summary}</CardText>
                                                        {Array.isArray(track.skills) && track.skills.length > 0 && (
                                                            <small className="text-muted">
                                                                {track.skills.join(' · ')}
                                                            </small>
                                                        )}
                                                    </CardBody>
                                                </Card>
                                            </Col>
                                        ))}
                                    </Row>
                                </div>
                            )}

                            {Array.isArray(profile.nowItems) && profile.nowItems.length > 0 && (
                                <div className="mt-4">
                                    <h4>Now</h4>
                                    <ul>
                                        {profile.nowItems.map((item, idx) => (
                                            <li key={idx}>
                                                <strong>[{item.category}] {item.label}:</strong> {item.detail}
                                                {isSafeHttpUrl(item.url) && (
                                                    <>
                                                        {' '}
                                                        <a
                                                            href={item.url}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                        >
                                                            Link
                                                        </a>
                                                    </>
                                                )}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}

                            {Array.isArray(profile.socials) && profile.socials.length > 0 && (
                                <div className="mt-4">
                                    <h4>Links</h4>
                                    <ul>
                                        {profile.socials
                                            .filter((social) => isSafeHttpUrl(social.url))
                                            .map((social, idx) => (
                                                <li key={idx}>
                                                    <a
                                                        href={social.url}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                    >
                                                        {social.label}
                                                        {social.handle ? ` (${social.handle})` : ''}
                                                    </a>
                                                </li>
                                            ))}
                                    </ul>
                                </div>
                            )}
                        </div>
                    )}
                </BasePage>
            </BaseLayout>
        );
    }
}

export default About;

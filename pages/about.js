import React from 'react';
import { Row, Col } from 'reactstrap';
import BaseLayout from '../components/layouts/BaseLayout';
import BasePage from '../components/BasePage';
import {
    AboutHero,
    CertificationsBar,
    FocusTracksSection,
    WorkPrinciplesSection,
    ImpactHighlightsSection,
    CurrentFocusPanel,
    OutsideOfCodePanel,
    AboutContactSection,
} from '../components/about/AboutSections';
import { getProfile } from '../actions';
import { isSafeHttpUrl } from '../helpers/utils';
import aboutData from '../data/aboutData.json';

const resolveArray = ( primary, fallback ) =>
    Array.isArray( primary ) && primary.length > 0 ? primary : fallback;

class About extends React.Component {
    static async getInitialProps() {
        let profile = null;
        try {
            profile = await getProfile();
        } catch ( err ) {
            console.error( err );
        }
        return { profile };
    }

    render() {
        const { fallbackProfile, hero, certifications, sections, workPrinciples, impactHighlights, outsideOfCode, contact } = aboutData;
        const profile = this.props.profile || fallbackProfile;
        const tracks = resolveArray( profile.tracks, fallbackProfile.tracks );
        const nowItems = resolveArray( profile.nowItems, fallbackProfile.nowItems );
        const socials = resolveArray( profile.socials, fallbackProfile.socials ).filter( ( s ) =>
            isSafeHttpUrl( s.url )
        );
        const openTo = profile.openTo || fallbackProfile.openTo;

        return (
            <BaseLayout { ...this.props.auth }>
                <BasePage className="about-page">
                    <div className="about-shell">
                        <AboutHero
                            profile={ profile }
                            hero={ hero }
                            socials={ socials }
                            fallbackName={ fallbackProfile.name }
                        />
                        <CertificationsBar certifications={ certifications } />
                        <FocusTracksSection title={ sections.focusTitle } tracks={ tracks } />
                        <WorkPrinciplesSection
                            title={ sections.principlesTitle }
                            principles={ workPrinciples }
                        />
                        <ImpactHighlightsSection
                            title={ sections.impactTitle }
                            link={ sections.impactLink }
                            highlights={ impactHighlights }
                        />
                        <section className="about-section">
                            <Row>
                                <Col lg="7" className="mb-3">
                                    <CurrentFocusPanel
                                        title={ sections.currentFocusTitle }
                                        nowItems={ nowItems }
                                        openTo={ openTo }
                                    />
                                </Col>
                                <Col lg="5" className="mb-3">
                                    <OutsideOfCodePanel outsideOfCode={ outsideOfCode } />
                                </Col>
                            </Row>
                        </section>
                        <AboutContactSection contact={ contact } socials={ socials } />
                    </div>
                </BasePage>
            </BaseLayout>
        );
    }
}

export default About;

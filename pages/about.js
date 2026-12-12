import React from 'react';
import Link from 'next/link';
import BaseLayout from '../components/layouts/BaseLayout';
import BasePage from '../components/BasePage';
import { Row, Col, Card, CardBody, CardTitle, CardText } from 'reactstrap';
import { getProfile } from '../actions';
import { isSafeHttpUrl } from '../helpers/utils';

const FALLBACK_PROFILE = {
    name: 'Guhaprasaanth Nandagopal',
    headline: 'Senior UI & Full-Stack Engineer building fast, dependable product interfaces.',
    subheadline:
        '9+ years crafting React, TypeScript, and Next.js frontends — alongside Node.js and Python backends — for high-trust fintech, energy, and healthcare teams.',
    bio: 'I specialize in turning complex, data-heavy workflows into clear, responsive interfaces that teams can ship and maintain with confidence. Across nine years at companies like JP Morgan Chase, Essent Guaranty, FreeWire Technologies, Wells Fargo, and Discover, I have led UI modernization, design-system adoption, micro-frontend migrations, and full-stack analytics dashboards.',
    tracks: [
        {
            title: 'Product UI & Design Systems',
            summary:
                'Accessible, responsive React, TypeScript, and Next.js interfaces built on shared systems like MDS Web UI and Material-UI.',
            skills: ['React', 'TypeScript', 'Next.js', 'MDS Web UI', 'Material-UI', 'Accessibility'],
        },
        {
            title: 'State, Testing & Scale',
            summary:
                'Predictable state with TanStack Query & Redux Toolkit, Webpack 5 Module Federation micro-frontends, and RTL/Cypress suites.',
            skills: ['TanStack Query', 'Redux Toolkit', 'Module Federation', 'RTL', 'Cypress', 'Jest'],
        },
        {
            title: 'Full-Stack & Data Visualization',
            summary:
                'Interactive analytics with D3.js, Chart.js, and ECharts backed by Node.js, GraphQL, Python Flask/Django, and Cloudflare Workers.',
            skills: ['Node.js', 'Python', 'GraphQL', 'D3.js / ECharts', 'AWS & Azure', 'Workers'],
        },
    ],
    nowItems: [
        {
            category: 'building',
            label: 'Customer Teller Express (CTLX) at JP Morgan Chase',
            detail:
                'Building performant React, TypeScript, and MDS Web UI workflows with TanStack Query server-state optimization and React Testing Library coverage.',
        },
        {
            category: 'exploring',
            label: 'Edge-native portfolio & Workers AI',
            detail:
                'Evolving this Next.js 16 portfolio on Cloudflare Workers, D1, KV caching, and streaming AI endpoints.',
        },
        {
            category: 'filming',
            label: 'UI architecture & Python walkthroughs (@guhandelta)',
            detail:
                'Sharing practical deep dives on React architecture, state management tradeoffs, and Python backends on YouTube.',
            url: 'https://www.youtube.com/@guhandelta',
        },
    ],
    socials: [
        {
            label: 'LinkedIn',
            url: 'https://www.linkedin.com/in/guhaprasaanthnandagopal/',
            handle: 'guhaprasaanthnandagopal',
        },
        {
            label: 'GitHub',
            url: 'https://github.com/guhandelta',
            handle: 'guhandelta',
        },
        {
            label: 'Medium',
            url: 'https://medium.com/@guhaprasaanth',
            handle: '@guhaprasaanth',
        },
        {
            label: 'DZone',
            url: 'https://dzone.com/users/5292216/guhaprasaanth.html',
            handle: 'guhaprasaanth',
        },
        {
            label: 'YouTube',
            url: 'https://www.youtube.com/@guhandelta',
            handle: '@guhandelta',
        },
    ],
    openTo:
        'Open to Senior/Staff UI Engineering, Frontend Architecture, and Full-Stack (TypeScript + Python) roles, advisory, and collaborations (Charlotte, NC · US Eastern Time).',
};

const CERTIFICATIONS = [
    {
        name: 'AWS Certified Developer',
        issuer: 'Associate · Amazon Web Services',
        icon: '/images/certs/aws-developer-associate.png',
    },
    {
        name: 'Certified UI / UX Designer',
        issuer: 'Meta',
        icon: '/images/certs/meta-ui-ux-designer.png',
    },
    {
        name: 'UX Design Certificate',
        issuer: 'Google · Coursera',
        icon: '/images/certs/google-ux-design.png',
    },
    {
        name: 'AI Professional Certificate',
        issuer: 'Google',
        icon: '/images/certs/google-ai-professional.png',
    },
    {
        name: 'Basic Chef Fluency',
        issuer: 'Progress Chef',
        icon: '/images/certs/chef-fluency-basic.png',
    },
];

const WORK_PRINCIPLES = [
    {
        title: 'Right-Sized State & Server Data',
        detail:
            'Separate server cache from UI state—using TanStack Query to cut redundant API traffic and Redux Toolkit when complex client workflows need predictable transitions.',
    },
    {
        title: 'Testing That Unblocks Releases',
        detail:
            'Test user-visible behavior with React Testing Library, Jest, and Cypress E2E coverage so teams ship to AWS and Azure with confidence.',
    },
    {
        title: 'Incremental Modernization',
        detail:
            'Ship value early through phased migrations—proven across JSTL-to-React/TS, SPA-to-Next.js, and monolith-to-Module Federation micro-frontends.',
    },
    {
        title: 'Bridging Design & Engineering',
        detail:
            'Formal UX training (Meta & Google UX) helps me partner early with designers on accessibility while keeping REST, GraphQL, and Python/Node contracts clean.',
    },
];

const IMPACT_HIGHLIGHTS = [
    {
        org: 'JP Morgan Chase',
        role: 'Sr Software Developer · Oct 2025 – Present',
        summary:
            'Building the Customer Teller Express (CTLX) UI with React, TypeScript, and MDS Web UI—optimizing server-state sync with TanStack Query and hardening releases with React Testing Library.',
    },
    {
        org: 'Essent Guaranty',
        role: 'Sr Software Developer · Dec 2023 – Sep 2025',
        summary:
            'Owned the mortgage insurance portal UI in React, Material-UI, and Redux Toolkit with predictable state architecture and RTL unit tests for Azure deployments.',
    },
    {
        org: 'FreeWire Technologies',
        role: 'Sr Software Developer · Dec 2022 – Dec 2023',
        summary:
            'Migrated the Asset Management Platform from a React monolith to Next.js and Webpack 5 Module Federation micro-frontends on AWS with RTL and Cypress E2E testing.',
    },
    {
        org: 'Wells Fargo, AT&T, Discover, Barclaycard & Cigna',
        role: 'Lead UI & Full-Stack Consultant · Apr 2018 – Nov 2022',
        summary:
            'Migrated brokerage UIs from JSTL to React/TS + AWS Lambda Node.js (Wells Fargo); built real-time analytics dashboards with Chart.js, D3.js, ECharts, GraphQL, and Python Flask.',
    },
];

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
        const profile = this.props.profile || FALLBACK_PROFILE;
        const tracks =
            Array.isArray(profile.tracks) && profile.tracks.length > 0
                ? profile.tracks
                : FALLBACK_PROFILE.tracks;
        const nowItems =
            Array.isArray(profile.nowItems) && profile.nowItems.length > 0
                ? profile.nowItems
                : FALLBACK_PROFILE.nowItems;
        const socials = (
            Array.isArray(profile.socials) && profile.socials.length > 0
                ? profile.socials
                : FALLBACK_PROFILE.socials
        ).filter((s) => isSafeHttpUrl(s.url));
        const openTo = profile.openTo || FALLBACK_PROFILE.openTo;

        return (
            <BaseLayout {...this.props.auth}>
                <BasePage className="about-page">
                    <div className="about-shell">
                        {/* 1. Welcoming Hero with Portrait & Direct Account Links */}
                        <section className="about-hero">
                            <div className="about-hero-grid">
                                <div className="about-portrait-wrap">
                                    <img
                                        src="/images/guha-profile.jpg"
                                        alt="Guhaprasaanth Nandagopal"
                                    />
                                </div>
                                <div>
                                    <span className="about-eyebrow">
                                        <span className="about-eyebrow-dot" aria-hidden="true" />
                                        Charlotte, NC · US Eastern Time
                                    </span>
                                    <h1 className="about-greeting">
                                        Hi, I&apos;m {profile.name || 'Guhaprasaanth Nandagopal'}
                                    </h1>
                                    <p className="about-subheadline">{profile.headline}</p>
                                    <p className="about-bio">{profile.bio}</p>
                                    <div className="about-quick-links">
                                        <a
                                            href="mailto:guhan.delta@gmail.com"
                                            className="about-social-pill is-primary"
                                        >
                                            Say Hello
                                        </a>
                                        {socials.map((social, idx) => (
                                            <a
                                                key={idx}
                                                href={social.url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="about-social-pill"
                                            >
                                                {social.label}
                                            </a>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </section>

                        {/* 2. Official Certification Badges & Education */}
                        <section className="about-certs-bar" aria-label="Certifications and Education">
                            <div className="about-certs-label">
                                Certifications &amp; Credentials
                            </div>
                            <div className="about-certs-grid">
                                {CERTIFICATIONS.map((cert) => (
                                    <div key={cert.name} className="about-cert-item">
                                        <img src={cert.icon} alt={`${cert.name} badge`} />
                                        <span className="about-cert-name">{cert.name}</span>
                                        <span className="about-cert-issuer">{cert.issuer}</span>
                                    </div>
                                ))}
                            </div>
                            <div className="about-education-line">
                                <strong>Education:</strong> M.S. IT Management (Campbellsville
                                University) · M.S. Computer Science (Marshall University) · B.E.
                                Computer Science &amp; Engineering
                            </div>
                        </section>

                        {/* 3. Core Specialties */}
                        <section className="about-section">
                            <div className="about-section-header">
                                <h2 className="about-section-title">What I Focus On</h2>
                            </div>
                            <Row>
                                {tracks.map((track, idx) => (
                                    <Col md="4" key={idx} className="mb-3">
                                        <Card className="about-card">
                                            <CardBody className="d-flex flex-column">
                                                <CardTitle tag="h3">{track.title}</CardTitle>
                                                <CardText>{track.summary}</CardText>
                                                {Array.isArray(track.skills) &&
                                                    track.skills.length > 0 && (
                                                        <div className="about-skill-chips">
                                                            {track.skills.map((skill, sIdx) => (
                                                                <span
                                                                    key={sIdx}
                                                                    className="about-skill-chip"
                                                                >
                                                                    {skill}
                                                                </span>
                                                            ))}
                                                        </div>
                                                    )}
                                            </CardBody>
                                        </Card>
                                    </Col>
                                ))}
                            </Row>
                        </section>

                        {/* 4. How I Work & Make Tradeoffs */}
                        <section className="about-section">
                            <div className="about-section-header">
                                <h2 className="about-section-title">
                                    How I Work &amp; Make Tradeoffs
                                </h2>
                            </div>
                            <Row>
                                {WORK_PRINCIPLES.map((principle) => (
                                    <Col md="6" key={principle.title} className="mb-3">
                                        <Card className="about-card">
                                            <CardBody>
                                                <CardTitle tag="h3">{principle.title}</CardTitle>
                                                <CardText className="mb-0">
                                                    {principle.detail}
                                                </CardText>
                                            </CardBody>
                                        </Card>
                                    </Col>
                                ))}
                            </Row>
                        </section>

                        {/* 5. High-Impact Experience & Proof */}
                        <section className="about-section">
                            <div className="about-section-header">
                                <h2 className="about-section-title">
                                    High-Impact Experience &amp; Proof
                                </h2>
                                <Link href="/portfolios" className="about-section-link">
                                    Full project archive &rarr;
                                </Link>
                            </div>
                            <Row>
                                {IMPACT_HIGHLIGHTS.map((item) => (
                                    <Col md="6" key={item.org} className="mb-3">
                                        <div className="about-proof-card">
                                            <div className="about-proof-org">{item.org}</div>
                                            <div className="about-proof-role">{item.role}</div>
                                            <p>{item.summary}</p>
                                        </div>
                                    </Col>
                                ))}
                            </Row>
                        </section>

                        {/* 6. Streamlined Side-by-Side: Current Focus & Outside of Code */}
                        <section className="about-section">
                            <Row>
                                <Col lg="7" className="mb-3">
                                    <div className="about-panel">
                                        <h2 className="about-section-title mb-3">
                                            Current Focus &amp; Availability
                                        </h2>
                                        <ul className="about-now-list">
                                            {nowItems.map((item, idx) => (
                                                <li key={idx}>
                                                    <span className="about-now-tag">
                                                        {item.category}
                                                    </span>
                                                    <strong>{item.label}:</strong> {item.detail}
                                                    {isSafeHttpUrl(item.url) && (
                                                        <>
                                                            {' '}
                                                            <a
                                                                href={item.url}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                            >
                                                                Watch &rarr;
                                                            </a>
                                                        </>
                                                    )}
                                                </li>
                                            ))}
                                        </ul>
                                        {openTo && (
                                            <div className="about-availability">
                                                <strong>Availability:</strong> {openTo}
                                            </div>
                                        )}
                                    </div>
                                </Col>
                                <Col lg="5" className="mb-3">
                                    <div className="about-panel">
                                        <h2 className="about-section-title mb-3">
                                            Outside of Code
                                        </h2>
                                        <p className="about-personal-copy">
                                            I&apos;m based in{' '}
                                            <strong>Charlotte, NC (US Eastern Time)</strong>, which
                                            makes collaborating across US and European time zones
                                            easy.
                                        </p>
                                        <p className="about-personal-copy">
                                            Most mornings start with a jog and yoga or meditation to
                                            stay clear-headed, and on weekends a good hike through
                                            the woods is my favorite way to recharge and appreciate
                                            nature.
                                        </p>
                                        <div className="about-personal-meta">
                                            <span className="about-personal-chip">
                                                Morning Jogging
                                            </span>
                                            <span className="about-personal-chip">
                                                Yoga &amp; Meditation
                                            </span>
                                            <span className="about-personal-chip">
                                                Woodland Hiking
                                            </span>
                                        </div>
                                    </div>
                                </Col>
                            </Row>
                        </section>

                        {/* 7. Warm Next Steps & Contact */}
                        <section className="about-contact">
                            <h3>Let&apos;s Build Something Useful</h3>
                            <p>
                                Whether you&apos;re hiring for a Senior/Staff UI or Full-Stack role,
                                modernizing a complex frontend, or just want to swap notes on React,
                                TypeScript, and Python, I&apos;d love to hear from you.
                            </p>
                            <div className="about-actions">
                                <a
                                    href="mailto:guhan.delta@gmail.com"
                                    className="about-btn-primary"
                                >
                                    guhan.delta@gmail.com
                                </a>
                                <Link href="/portfolios" className="about-btn-secondary">
                                    Explore Projects
                                </Link>
                                <Link href="/blog" className="about-btn-secondary">
                                    Read Blog
                                </Link>
                                <Link href="/cv" className="about-btn-secondary">
                                    View CV
                                </Link>
                                {socials.map((social, idx) => (
                                    <a
                                        key={idx}
                                        href={social.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="about-btn-secondary"
                                    >
                                        {social.label}
                                    </a>
                                ))}
                            </div>
                        </section>
                    </div>
                </BasePage>
            </BaseLayout>
        );
    }
}

export default About;

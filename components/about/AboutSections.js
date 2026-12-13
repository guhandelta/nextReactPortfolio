import React from 'react';
import Link from 'next/link';
import { Row, Col, Card, CardBody, CardTitle, CardText } from 'reactstrap';
import { isSafeHttpUrl } from '../../helpers/utils';

export const SectionHeader = ({ title, link }) => (
    <div className="about-section-header">
        <h2 className="about-section-title">{title}</h2>
        {link && (
            <Link href={link.href} className="about-section-link">
                {link.label} &rarr;
            </Link>
        )}
    </div>
);

export const ChipList = ({ items, containerClassName, chipClassName }) => {
    if (!Array.isArray(items) || items.length === 0) {
        return null;
    }
    return (
        <div className={containerClassName}>
            {items.map((item, idx) => (
                <span key={`${item}-${idx}`} className={chipClassName}>
                    {item}
                </span>
            ))}
        </div>
    );
};

export const SocialLinks = ({ socials, className }) => {
    if (!Array.isArray(socials) || socials.length === 0) {
        return null;
    }
    return socials.map((social, idx) => (
        <a
            key={`${social.label}-${idx}`}
            href={social.url}
            target="_blank"
            rel="noopener noreferrer"
            className={className}
        >
            {social.label}
        </a>
    ));
};

export const AboutHero = ({ profile, hero, socials, fallbackName }) => (
    <section className="about-hero">
        <div className="about-hero-grid">
            <div className="about-portrait-wrap">
                <img src={hero.portrait.src} alt={hero.portrait.alt} />
            </div>
            <div>
                <span className="about-eyebrow">
                    <span className="about-eyebrow-dot" aria-hidden="true" />
                    {hero.location}
                </span>
                <h1 className="about-greeting">
                    Hi, I&apos;m {profile.name || fallbackName}
                </h1>
                <p className="about-subheadline">{profile.headline}</p>
                <p className="about-bio">{profile.bio}</p>
                <div className="about-quick-links">
                    <a
                        href={hero.primaryCta.href}
                        className="about-social-pill is-primary"
                    >
                        {hero.primaryCta.label}
                    </a>
                    <SocialLinks socials={socials} className="about-social-pill" />
                </div>
            </div>
        </div>
    </section>
);

export const CertificationsBar = ({ certifications }) => (
    <section className="about-certs-bar" aria-label={certifications.ariaLabel}>
        <div className="about-certs-label">{certifications.label}</div>
        <div className="about-certs-grid">
            {certifications.items.map((cert) => (
                <div key={cert.name} className="about-cert-item">
                    <img src={cert.icon} alt={`${cert.name} badge`} />
                    <span className="about-cert-name">{cert.name}</span>
                    <span className="about-cert-issuer">{cert.issuer}</span>
                </div>
            ))}
        </div>
        <div className="about-education-line">
            <strong>{certifications.education.label}</strong>{' '}
            {certifications.education.summary}
        </div>
    </section>
);

export const FocusTracksSection = ({ title, tracks }) => (
    <section className="about-section">
        <SectionHeader title={title} />
        <Row>
            {tracks.map((track, idx) => (
                <Col md="4" key={track.title || idx} className="mb-3">
                    <Card className="about-card">
                        <CardBody className="d-flex flex-column">
                            <CardTitle tag="h3">{track.title}</CardTitle>
                            <CardText>{track.summary}</CardText>
                            <ChipList
                                items={track.skills}
                                containerClassName="about-skill-chips"
                                chipClassName="about-skill-chip"
                            />
                        </CardBody>
                    </Card>
                </Col>
            ))}
        </Row>
    </section>
);

export const WorkPrinciplesSection = ({ title, principles }) => (
    <section className="about-section">
        <SectionHeader title={title} />
        <Row>
            {principles.map((principle) => (
                <Col md="6" key={principle.title} className="mb-3">
                    <Card className="about-card">
                        <CardBody>
                            <CardTitle tag="h3">{principle.title}</CardTitle>
                            <CardText className="mb-0">{principle.detail}</CardText>
                        </CardBody>
                    </Card>
                </Col>
            ))}
        </Row>
    </section>
);

export const ImpactHighlightsSection = ({ title, link, highlights }) => (
    <section className="about-section">
        <SectionHeader title={title} link={link} />
        <Row>
            {highlights.map((item) => (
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
);

export const CurrentFocusPanel = ({ title, nowItems, openTo }) => (
    <div className="about-panel">
        <h2 className="about-section-title mb-3">{title}</h2>
        <ul className="about-now-list">
            {nowItems.map((item, idx) => (
                <li key={item.label || idx}>
                    <span className="about-now-tag">{item.category}</span>
                    <strong>{item.label}:</strong> {item.detail}
                    {isSafeHttpUrl(item.url) && (
                        <>
                            {' '}
                            <a href={item.url} target="_blank" rel="noopener noreferrer">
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
);

export const OutsideOfCodePanel = ({ outsideOfCode }) => (
    <div className="about-panel">
        <h2 className="about-section-title mb-3">{outsideOfCode.title}</h2>
        {outsideOfCode.paragraphs.map((paragraph, idx) => (
            <p key={idx} className="about-personal-copy">
                {paragraph.prefix}
                {paragraph.highlight && <strong>{paragraph.highlight}</strong>}
                {paragraph.suffix}
            </p>
        ))}
        <ChipList
            items={outsideOfCode.chips}
            containerClassName="about-personal-meta"
            chipClassName="about-personal-chip"
        />
    </div>
);

export const AboutContactSection = ({ contact, socials }) => (
    <section className="about-contact">
        <h3>{contact.title}</h3>
        <p>{contact.description}</p>
        <div className="about-actions">
            <a href={contact.email.href} className="about-btn-primary">
                {contact.email.label}
            </a>
            {contact.internalLinks.map((link) => (
                <Link key={link.href} href={link.href} className="about-btn-secondary">
                    {link.label}
                </Link>
            ))}
            <SocialLinks socials={socials} className="about-btn-secondary" />
        </div>
    </section>
);

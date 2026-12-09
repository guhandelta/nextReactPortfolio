import React from 'react';
import BaseLayout from '../components/layouts/BaseLayout';
import BasePage from '../components/BasePage';

const RESUME_DRIVE_FILE_ID = '1Df1hVb7piSh5REjaVmddQcKfRcuLs8Im';
const RESUME_PREVIEW_URL = `https://drive.google.com/file/d/${RESUME_DRIVE_FILE_ID}/preview`;
const RESUME_VIEW_URL = `https://drive.google.com/file/d/${RESUME_DRIVE_FILE_ID}/view?usp=drive_link`;
const RESUME_DOWNLOAD_URL = `https://drive.google.com/uc?export=download&id=${RESUME_DRIVE_FILE_ID}`;

class CV extends React.Component {
    render() {
        return (
            <BaseLayout {...this.props.auth}>
                <BasePage className="cv-page" title="Resume">
                    <div className="cv-actions mb-4">
                        <a
                            href={RESUME_DOWNLOAD_URL}
                            className="btn btn-primary me-2"
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            Download PDF
                        </a>
                        <a
                            href={RESUME_VIEW_URL}
                            className="btn btn-outline-secondary"
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            Open in Google Drive
                        </a>
                    </div>
                    <div className="cv-frame-wrapper">
                        <iframe
                            src={RESUME_PREVIEW_URL}
                            title="Resume"
                            className="cv-iframe"
                            allow="autoplay"
                        />
                    </div>
                </BasePage>
            </BaseLayout>
        );
    }
}

export default CV;

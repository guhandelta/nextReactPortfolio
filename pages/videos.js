import React from 'react';
import BaseLayout from '../components/layouts/BaseLayout';
import BasePage from '../components/BasePage';
import VideoGallery from '../components/videos/VideoGallery';
import { getVideos } from '../actions';

const DEFAULT_CHANNEL_URL = 'https://www.youtube.com/guhandelta';

/**
 * Public YouTube Videos page (`/videos`).
 * Loads uploads from the Cloudflare Workers `/api/v1/videos` endpoint during SSR
 * and renders the latest upload hero card plus a 3-column grid of more uploads.
 */
class Videos extends React.Component {
    static async getInitialProps() {
        let videos = [];
        let channelUrl = DEFAULT_CHANNEL_URL;
        let loadError = null;

        try {
            const data = await getVideos({ limit: 30 });
            videos = Array.isArray(data?.videos) ? data.videos : [];
            if (data?.channel?.url) {
                channelUrl = data.channel.url;
            }
        } catch (err) {
            loadError = err?.message || 'Unable to load YouTube videos right now.';
        }

        return { videos, channelUrl, loadError };
    }

    render() {
        const { videos, channelUrl, loadError, auth } = this.props;
        return (
            <BaseLayout {...auth}>
                <BasePage className="videos-page">
                    <VideoGallery
                        videos={videos}
                        channelUrl={channelUrl}
                        loadError={loadError}
                    />
                </BasePage>
            </BaseLayout>
        );
    }
}

export default Videos;

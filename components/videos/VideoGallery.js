import React, { useCallback, useEffect, useRef, useState } from 'react';
import { isSafeHttpUrl } from '../../helpers/utils';

const DEFAULT_CHANNEL_URL = 'https://www.youtube.com/guhandelta';
const YOUTUBE_VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{6,20}$/;

/**
 * Resolves a validated YouTube watch URL for a video entry.
 *
 * @param {{ url?: string, videoId?: string } | null | undefined} video
 * @returns {string}
 */
export function resolveVideoWatchUrl(video) {
    if (isSafeHttpUrl(video?.url)) {
        return video.url.trim();
    }
    if (typeof video?.videoId === 'string' && video.videoId.trim()) {
        return `https://www.youtube.com/watch?v=${encodeURIComponent(video.videoId.trim())}`;
    }
    return DEFAULT_CHANNEL_URL;
}

/**
 * Builds a privacy-enhanced muted interactive YouTube embed URL for inline hover playback.
 * Returns an empty string when `video.videoId` is missing or malformed.
 *
 * @param {{ videoId?: string } | null | undefined} video
 * @returns {string}
 */
export function resolveVideoEmbedUrl(video) {
    const id = typeof video?.videoId === 'string' ? video.videoId.trim() : '';
    if (!YOUTUBE_VIDEO_ID_PATTERN.test(id)) {
        return '';
    }
    return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&mute=1&controls=1&playsinline=1&rel=0`;
}

/**
 * Resolves the crispest available YouTube thumbnail URL.
 * Prefers `maxresdefault.jpg` (1280x720 16:9 without letterbox bars) and falls back
 * to the API's thumbnail URL or `hqdefault.jpg` if `maxresdefault.jpg` fails to load.
 *
 * @param {{ videoId?: string, thumbnail?: string } | null | undefined} video
 * @param {boolean} [useFallback=false]
 * @returns {string}
 */
export function resolveHighResThumbnail(video, useFallback = false) {
    const id = typeof video?.videoId === 'string' ? video.videoId.trim() : '';
    if (!useFallback && id) {
        return `https://i.ytimg.com/vi/${encodeURIComponent(id)}/maxresdefault.jpg`;
    }
    if (isSafeHttpUrl(video?.thumbnail)) {
        return video.thumbnail.trim();
    }
    if (id) {
        return `https://i.ytimg.com/vi/${encodeURIComponent(id)}/hqdefault.jpg`;
    }
    return '';
}

function prefersReducedMotion() {
    return Boolean(
        typeof window !== 'undefined' &&
            typeof window.matchMedia === 'function' &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
}

const VideoCardImage = ({ video, eager = false }) => {
    const [useFallback, setUseFallback] = useState(false);
    const src = resolveHighResThumbnail(video, useFallback);
    if (!src) return null;

    return (
        <img
            className="yt-card-thumb"
            src={src}
            alt=""
            loading={eager ? 'eager' : 'lazy'}
            decoding="async"
            onError={() => setUseFallback(true)}
        />
    );
};

const VideoCardMedia = ({ video, eager = false, isPlaying, iframeLoaded, onIframeLoad }) => {
    const embedUrl = isPlaying ? resolveVideoEmbedUrl(video) : '';

    return (
        <div className="yt-card-media">
            <VideoCardImage video={video} eager={eager} />
            {embedUrl && (
                <iframe
                    className={`yt-card-iframe${iframeLoaded ? ' is-loaded' : ''}`}
                    src={embedUrl}
                    title={video.title ? `${video.title} inline player` : 'YouTube video player'}
                    allow="autoplay; encrypted-media; picture-in-picture"
                    allowFullScreen
                    onLoad={onIframeLoad}
                />
            )}
        </div>
    );
};

/**
 * YouTube video gallery displaying the newest video as a full-width "Latest upload"
 * hero card followed by a responsive 3-column "More uploads" grid.
 *
 * Uses a privacy-enhanced façade pattern: hovering a card for `hoverDelayMs` mounts
 * a muted interactive `youtube-nocookie.com` player elevated above the stretched-link
 * overlay so inline controls work while the title/CTA still open YouTube directly.
 *
 * @param {{ videos?: Array<any>, channelUrl?: string, loadError?: string | null, hoverDelayMs?: number }} props
 */
export default function VideoGallery({
    videos = [],
    channelUrl = DEFAULT_CHANNEL_URL,
    loadError = null,
    hoverDelayMs = 350,
}) {
    const [activeCardKey, setActiveCardKey] = useState(null);
    const [iframeLoaded, setIframeLoaded] = useState(false);
    const hoverTimerRef = useRef(null);

    const clearHoverTimer = useCallback(() => {
        if (hoverTimerRef.current) {
            clearTimeout(hoverTimerRef.current);
            hoverTimerRef.current = null;
        }
    }, []);

    useEffect(() => () => clearHoverTimer(), [clearHoverTimer]);

    const handleCardMouseEnter = useCallback(
        (cardKey, video) => {
            clearHoverTimer();
            const embedUrl = resolveVideoEmbedUrl(video);
            if (!embedUrl || prefersReducedMotion()) {
                setActiveCardKey(null);
                setIframeLoaded(false);
                return;
            }
            if (activeCardKey === cardKey) {
                return;
            }
            setActiveCardKey(null);
            setIframeLoaded(false);
            hoverTimerRef.current = setTimeout(() => {
                setIframeLoaded(false);
                setActiveCardKey(cardKey);
            }, hoverDelayMs);
        },
        [activeCardKey, clearHoverTimer, hoverDelayMs]
    );

    const handleCardMouseLeave = useCallback(() => {
        clearHoverTimer();
        if (document.fullscreenElement) {
            return;
        }
        setActiveCardKey(null);
        setIframeLoaded(false);
    }, [clearHoverTimer]);

    const safeChannelUrl = isSafeHttpUrl(channelUrl) ? channelUrl.trim() : DEFAULT_CHANNEL_URL;
    const list = Array.isArray(videos) ? videos : [];

    if (list.length === 0) {
        return (
            <div className="yt-shell">
                <header className="yt-header-bar">
                    <div>
                        <span className="yt-channel-kicker">@guhandelta</span>
                        <h1 className="yt-page-title">YouTube Videos</h1>
                    </div>
                    <a
                        href={safeChannelUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="yt-channel-link"
                    >
                        Visit Channel &#8599;
                    </a>
                </header>
                <div className="yt-empty-card">
                    <h2>No videos available right now</h2>
                    <p>{loadError || 'Check back soon or browse all uploads directly on YouTube.'}</p>
                    <a
                        href={safeChannelUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="yt-empty-cta"
                    >
                        Watch on YouTube &#8599;
                    </a>
                </div>
            </div>
        );
    }

    const [latestVideo, ...moreVideos] = list;
    const isFeaturedPlaying = activeCardKey === 'featured';

    return (
        <div className="yt-shell">
            <header className="yt-header-bar">
                <div>
                    <span className="yt-channel-kicker">@guhandelta</span>
                    <h1 className="yt-page-title">YouTube Videos</h1>
                </div>
                <a
                    href={safeChannelUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="yt-channel-link"
                >
                    Visit Channel &#8599;
                </a>
            </header>

            <article
                className={`yt-featured-card${isFeaturedPlaying ? ' is-playing' : ''}`}
                onMouseEnter={() => handleCardMouseEnter('featured', latestVideo)}
                onMouseLeave={handleCardMouseLeave}
            >
                <VideoCardMedia
                    video={latestVideo}
                    eager={true}
                    isPlaying={isFeaturedPlaying}
                    iframeLoaded={iframeLoaded}
                    onIframeLoad={() => setIframeLoaded(true)}
                />
                <div className="yt-featured-body">
                    <span className="yt-latest-kicker">Latest upload</span>
                    <h2 className="yt-featured-title">
                        <a
                            href={resolveVideoWatchUrl(latestVideo)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="yt-card-link"
                        >
                            {latestVideo.title}
                        </a>
                    </h2>
                    <span className="yt-watch-cta" aria-hidden="true">
                        Watch on YouTube &#8599;
                    </span>
                </div>
            </article>

            {moreVideos.length > 0 && (
                <section className="yt-more-section" aria-labelledby="yt-more-heading">
                    <h2 id="yt-more-heading" className="yt-section-heading">
                        More uploads
                    </h2>
                    <div className="yt-grid">
                        {moreVideos.map((video, index) => {
                            const cardKey = `grid-${video.videoId || index}`;
                            const isPlaying = activeCardKey === cardKey;
                            return (
                                <article
                                    key={video.videoId || index}
                                    className={`yt-video-card${isPlaying ? ' is-playing' : ''}`}
                                    onMouseEnter={() => handleCardMouseEnter(cardKey, video)}
                                    onMouseLeave={handleCardMouseLeave}
                                >
                                    <VideoCardMedia
                                        video={video}
                                        isPlaying={isPlaying}
                                        iframeLoaded={iframeLoaded}
                                        onIframeLoad={() => setIframeLoaded(true)}
                                    />
                                    <div className="yt-video-body">
                                        <h3 className="yt-video-title">
                                            <a
                                                href={resolveVideoWatchUrl(video)}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="yt-card-link"
                                            >
                                                {video.title}
                                            </a>
                                        </h3>
                                        <span className="yt-watch-cta" aria-hidden="true">
                                            Watch on YouTube &#8599;
                                        </span>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                </section>
            )}
        </div>
    );
}

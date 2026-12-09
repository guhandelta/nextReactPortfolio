import React, { useEffect } from 'react';

const CloseIcon = () => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <line x1="18" y1="6" x2="6" y2="18" />
        <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
);

const ChevronLeftIcon = () => (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <polyline points="15 18 9 12 15 6" />
    </svg>
);

const ChevronRightIcon = () => (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <polyline points="9 18 15 12 9 6" />
    </svg>
);

const ImageLightbox = ({ images = [], activeIndex = -1, onClose, onNavigate }) => {
    const isOpen = activeIndex >= 0 && activeIndex < images.length;
    const hasMultiple = images.length > 1;

    useEffect(() => {
        if (!isOpen) return undefined;

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        const handleKeyDown = (event) => {
            if (event.key === 'Escape') {
                onClose();
            } else if (hasMultiple && event.key === 'ArrowLeft') {
                onNavigate((activeIndex - 1 + images.length) % images.length);
            } else if (hasMultiple && event.key === 'ArrowRight') {
                onNavigate((activeIndex + 1) % images.length);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [isOpen, activeIndex, images.length, hasMultiple, onClose, onNavigate]);

    if (!isOpen) {
        return null;
    }

    const current = images[activeIndex];
    const caption = current.caption || current.alt || '';

    return (
        <div
            className="blog-lightbox"
            role="dialog"
            aria-modal="true"
            aria-label={caption || 'Enlarged image'}
            onClick={onClose}
        >
            <div className="blog-lightbox-topbar" onClick={(e) => e.stopPropagation()}>
                {hasMultiple ? (
                    <span className="blog-lightbox-counter">
                        {activeIndex + 1} / {images.length}
                    </span>
                ) : (
                    <span />
                )}
                <button
                    type="button"
                    className="blog-lightbox-close"
                    onClick={onClose}
                    aria-label="Close image viewer"
                >
                    <CloseIcon />
                </button>
            </div>

            {hasMultiple && (
                <button
                    type="button"
                    className="blog-lightbox-nav blog-lightbox-prev"
                    onClick={(e) => {
                        e.stopPropagation();
                        onNavigate((activeIndex - 1 + images.length) % images.length);
                    }}
                    aria-label="Previous image"
                >
                    <ChevronLeftIcon />
                </button>
            )}

            <figure className="blog-lightbox-stage" onClick={(e) => e.stopPropagation()}>
                <img
                    src={current.src}
                    alt={current.alt || ''}
                    className="blog-lightbox-img"
                />
                {caption && <figcaption className="blog-lightbox-caption">{caption}</figcaption>}
            </figure>

            {hasMultiple && (
                <button
                    type="button"
                    className="blog-lightbox-nav blog-lightbox-next"
                    onClick={(e) => {
                        e.stopPropagation();
                        onNavigate((activeIndex + 1) % images.length);
                    }}
                    aria-label="Next image"
                >
                    <ChevronRightIcon />
                </button>
            )}
        </div>
    );
};

export default ImageLightbox;

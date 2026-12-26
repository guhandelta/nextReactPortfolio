import React, { useEffect, useId, useState } from 'react';
import {
    PALETTES,
    THEME_STORAGE_KEY,
    applyChoice,
    applyStoredChoice,
    writeStoredChoice,
} from '../../helpers/theme';

const svgProps = {
    viewBox: '0 0 24 24',
    width: '1em',
    height: '1em',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
    focusable: false,
};

/**
 * Five theme options shown in header order: Auto first, then the four palettes.
 * Labels and descriptions derive from `PALETTES` so they cannot drift.
 */
export const THEME_OPTIONS = [
    {
        choice: 'auto',
        name: 'Auto',
        description: 'Follows your device setting',
        icon: (
            <svg {...svgProps}>
                <circle cx="12" cy="12" r="9" />
                <path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" />
            </svg>
        ),
    },
    {
        choice: 'calm',
        name: PALETTES.calm.label,
        description: PALETTES.calm.description,
        icon: (
            <svg {...svgProps}>
                <path d="M4 20c0-9 5-14 16-16-1 11-6 16-14 16" />
                <path d="M4 20l8-8" />
            </svg>
        ),
    },
    {
        choice: 'energize',
        name: PALETTES.energize.label,
        description: PALETTES.energize.description,
        icon: (
            <svg {...svgProps}>
                <path d="M13 2L4 14h7l-1 8 9-12h-7z" />
            </svg>
        ),
    },
    {
        choice: 'focus',
        name: PALETTES.focus.label,
        description: PALETTES.focus.description,
        icon: (
            <svg {...svgProps}>
                <circle cx="12" cy="12" r="9" />
                <circle cx="12" cy="12" r="5" />
                <circle cx="12" cy="12" r="1" />
            </svg>
        ),
    },
    {
        choice: 'warm',
        name: PALETTES.warm.label,
        description: PALETTES.warm.description,
        icon: (
            <svg {...svgProps}>
                <path d="M12 22a6 6 0 0 0 6-6c0-4-3-6-4-10-2 2-2 4-2 4-1-1-2-2-2-4-3 3-6 6-6 10a6 6 0 0 0 6 6z" />
            </svg>
        ),
    },
];

/**
 * Header color theme switcher with five icon buttons (`Auto`, `Calm`, `Energize`,
 * `Focus`, `Warm`). Marks the active selection with `aria-pressed`, shows hover/focus
 * tooltips, follows OS changes in `auto` mode, and syncs across browser tabs.
 */
export default function ThemeSwitcher() {
    const [choice, setChoice] = useState('auto');
    const groupId = useId();

    useEffect(() => {
        setChoice(applyStoredChoice());
        const onStorage = (event) => {
            if (!event.key || event.key === THEME_STORAGE_KEY) {
                setChoice(applyStoredChoice());
            }
        };
        window.addEventListener('storage', onStorage);
        return () => window.removeEventListener('storage', onStorage);
    }, []);

    useEffect(() => {
        if (choice !== 'auto' || typeof window.matchMedia !== 'function') {
            return undefined;
        }
        const media = window.matchMedia('(prefers-color-scheme: dark)');
        const onChange = () => applyChoice('auto');
        media.addEventListener('change', onChange);
        return () => media.removeEventListener('change', onChange);
    }, [choice]);

    function choose(next) {
        setChoice(next);
        applyChoice(next);
        writeStoredChoice(next);
    }

    return (
        <div role="group" aria-labelledby={groupId} className="theme-switcher">
            <span id={groupId} className="sr-only">
                Color theme
            </span>
            {THEME_OPTIONS.map((option) => {
                const pressed = option.choice === choice;
                return (
                    <button
                        key={option.choice}
                        type="button"
                        className="theme-switcher-btn"
                        aria-pressed={pressed}
                        aria-label={`${option.name} theme: ${option.description}`}
                        title={option.name}
                        onClick={() => choose(option.choice)}
                    >
                        {option.icon}
                        <span role="tooltip" className="theme-switcher-tip">
                            {option.name}
                        </span>
                    </button>
                );
            })}
        </div>
    );
}

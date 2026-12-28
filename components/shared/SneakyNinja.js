import { useCallback, useEffect, useId, useRef, useState } from 'react';

export const SYNDICATE_LEDGER_URL = 'https://guhandelta.github.io/Syndicate-Ledger/';

export const DEFAULT_INITIAL_DELAY_RANGE = [ 8000, 24000 ];
export const DEFAULT_REAPPEAR_DELAY_RANGE = [ 18000, 65000 ];
export const DEFAULT_VISIBLE_DURATION_RANGE = [ 2600, 4200 ];

export const NINJA_ANIMATIONS = [
    'smoke-poof',
    'rope-drop',
    'side-peek',
    'shadow-dash',
    'somersault-hop',
    'trapdoor-pop',
];

function randomInRange( [ min, max ], randomFn ) {
    return Math.round( min + randomFn() * ( max - min ) );
}

/**
 * Picks a sporadic delay skewed toward longer quiet stretches between appearances.
 *
 * @param {[number, number]} range
 * @param {() => number} [randomFn]
 * @returns {number}
 */
export function pickSporadicDelay( [ min, max ], randomFn = Math.random ) {
    const skewed = Math.pow( randomFn(), 0.72 );
    return Math.round( min + skewed * ( max - min ) );
}

/**
 * Selects the stealth opacity for an appearance. Most appearances (~70%) spawn
 * as faded shadow-ninjas (`0.22`–`0.48`), while rarer ones are clearer (`0.72`–`0.96`).
 *
 * @param {() => number} [randomFn]
 * @returns {number}
 */
export function pickStealthOpacity( randomFn = Math.random ) {
    const roll = randomFn();
    if ( roll < 0.7 ) {
        return Number( ( 0.22 + ( roll / 0.7 ) * 0.26 ).toFixed( 2 ) );
    }
    return Number( ( 0.72 + ( ( roll - 0.7 ) / 0.3 ) * 0.24 ).toFixed( 2 ) );
}

/**
 * Picks the next ninja entrance/exit animation while guaranteeing it differs
 * from the previous appearance.
 *
 * @param {string} prevAnimation
 * @param {() => number} [randomFn]
 * @returns {string}
 */
export function pickNextAnimation( prevAnimation, randomFn = Math.random ) {
    const candidates = NINJA_ANIMATIONS.filter( ( name ) => name !== prevAnimation );
    const index = Math.floor( randomFn() * candidates.length );
    return candidates[ Math.min( index, candidates.length - 1 ) ];
}

/**
 * Selects a safe clickable viewport percentage coordinate across the screen.
 *
 * @param {() => number} [randomFn]
 * @returns {{ xPct: number, yPct: number }}
 */
export function pickRandomSpot( randomFn = Math.random ) {
    return {
        xPct: Math.round( 12 + randomFn() * 76 ),
        yPct: Math.round( 16 + randomFn() * 68 ),
    };
}

/**
 * Computes the nearest screen corner and pixel translation vector for the
 * sad sulking ninja walk-off animation.
 *
 * @param {number} xPct
 * @param {number} yPct
 * @param {number} [viewportWidth]
 * @param {number} [viewportHeight]
 * @returns {{ corner: string, dxPx: number, dyPx: number, facing: 'left' | 'right' }}
 */
export function computeNearestCornerWalk(
    xPct,
    yPct,
    viewportWidth = 1280,
    viewportHeight = 800
) {
    const isLeft = xPct < 50;
    const isTop = yPct < 50;
    const corner = `${ isTop ? 'top' : 'bottom' }-${ isLeft ? 'left' : 'right' }`;
    const targetXPct = isLeft ? 2 : 98;
    const targetYPct = isTop ? 3 : 97;

    return {
        corner,
        dxPx: Math.round( ( ( targetXPct - xPct ) / 100 ) * viewportWidth ),
        dyPx: Math.round( ( ( targetYPct - yPct ) / 100 ) * viewportHeight ),
        facing: isLeft ? 'left' : 'right',
    };
}

/**
 * Computes how a sneaking ninja drifts with page scroll relative to where it
 * spawned, progressively fading it and reporting when it is lost off-screen.
 *
 * @param {number} yPct
 * @param {number} spawnScrollY
 * @param {number} currentScrollY
 * @param {number} [viewportHeight]
 * @returns {{ deltaY: number, scrollFade: number, effectiveYPct: number, isLost: boolean }}
 */
export function computeScrollDrift(
    yPct,
    spawnScrollY,
    currentScrollY,
    viewportHeight = 800
) {
    const safeHeight = viewportHeight > 0 ? viewportHeight : 800;
    const deltaY = Math.round( spawnScrollY - currentScrollY );
    const maxDrift = safeHeight * 0.45;
    const currentViewportY = ( yPct / 100 ) * safeHeight + deltaY;
    const isLost =
        currentViewportY < -60 ||
        currentViewportY > safeHeight + 60 ||
        Math.abs( deltaY ) >= maxDrift;
    const scrollFade = isLost
        ? 0
        : Number( Math.max( 0.15, 1 - Math.abs( deltaY ) / maxDrift ).toFixed( 2 ) );
    const effectiveYPct = Math.min(
        86,
        Math.max( 14, Math.round( ( currentViewportY / safeHeight ) * 100 ) )
    );

    return {
        deltaY,
        scrollFade,
        effectiveYPct,
        isLost,
    };
}

const SneakyNinjaSvg = ( { mood, animation, isWalking } ) => {
    const isSulking = mood === 'sulking';

    return (
        <svg
            viewBox="0 0 80 80"
            width="76"
            height="76"
            className={ `sneaky-ninja-svg${ isSulking ? ' is-sulking' : '' }${ isWalking ? ' is-walking' : '' }` }
            aria-hidden="true"
        >
            { animation === 'rope-drop' && !isSulking && (
                <line
                    x1="40"
                    y1="-40"
                    x2="40"
                    y2="14"
                    className="ninja-rope"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeDasharray="3 2"
                />
            ) }

            { animation === 'smoke-poof' && !isSulking && (
                <g className="ninja-smoke">
                    <circle cx="24" cy="54" r="10" fill="currentColor" opacity="0.2" />
                    <circle cx="56" cy="52" r="11" fill="currentColor" opacity="0.2" />
                    <circle cx="40" cy="60" r="12" fill="currentColor" opacity="0.18" />
                </g>
            ) }

            {/* Katana hilt peeking over shoulder */ }
            <g className="ninja-katana">
                <line
                    x1="50"
                    y1="26"
                    x2="63"
                    y2="11"
                    stroke="#334155"
                    strokeWidth="4"
                    strokeLinecap="round"
                />
                <line
                    x1="54"
                    y1="21"
                    x2="60"
                    y2="14"
                    stroke="#dc2626"
                    strokeWidth="1.6"
                    strokeDasharray="2 2"
                />
                <rect
                    x="47"
                    y="24"
                    width="8"
                    height="2.5"
                    rx="1"
                    transform="rotate(-48 51 25)"
                    fill="#eab308"
                />
            </g>

            {/* Ground shadow */ }
            <ellipse cx="40" cy="72" rx="18" ry="4" fill="#0f172a" opacity="0.25" />

            {/* Legs */ }
            <g className="ninja-leg ninja-leg-left">
                <path
                    d="M34 55 L29 68 L23 68"
                    stroke="#1e293b"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="none"
                />
            </g>
            <g className="ninja-leg ninja-leg-right">
                <path
                    d="M46 55 L51 68 L57 68"
                    stroke="#0f172a"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="none"
                />
            </g>

            {/* Torso */ }
            <path
                d="M27 41 C27 36, 53 36, 53 41 L51 58 C46 61, 34 61, 29 58 Z"
                fill="#1e293b"
                stroke="#0f172a"
                strokeWidth="1.5"
            />
            {/* Crimson sash */ }
            <path d="M29 50 Q40 53 51 50" stroke="#dc2626" strokeWidth="3.5" fill="none" />

            {/* Arms */ }
            { isSulking ? (
                <g className="ninja-arms-sulk">
                    <path
                        d="M28 43 L22 57"
                        stroke="#1e293b"
                        strokeWidth="5"
                        strokeLinecap="round"
                    />
                    <path
                        d="M52 43 L58 57"
                        stroke="#1e293b"
                        strokeWidth="5"
                        strokeLinecap="round"
                    />
                </g>
            ) : (
                <g className="ninja-arms-sneak">
                    <path
                        d="M28 43 L19 49 L25 53"
                        stroke="#1e293b"
                        strokeWidth="5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        fill="none"
                    />
                    <path
                        d="M52 43 L61 48 L56 53"
                        stroke="#1e293b"
                        strokeWidth="5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        fill="none"
                    />
                </g>
            ) }

            {/* Bowed/tilted head group */ }
            <g className={ `ninja-head${ isSulking ? ' is-sulking' : '' }` }>
                {/* Headband tails */ }
                { isSulking ? (
                    <g className="ninja-tails is-drooping">
                        <path
                            d="M55 24 Q62 34 59 46"
                            stroke="#dc2626"
                            strokeWidth="3.2"
                            strokeLinecap="round"
                            fill="none"
                        />
                        <path
                            d="M56 26 Q66 36 63 48"
                            stroke="#b91c1c"
                            strokeWidth="2.6"
                            strokeLinecap="round"
                            fill="none"
                        />
                    </g>
                ) : (
                    <g className="ninja-tails">
                        <path
                            d="M56 22 Q67 16 74 22"
                            stroke="#dc2626"
                            strokeWidth="3.5"
                            strokeLinecap="round"
                            fill="none"
                        />
                        <path
                            d="M56 25 Q66 25 72 31"
                            stroke="#b91c1c"
                            strokeWidth="2.8"
                            strokeLinecap="round"
                            fill="none"
                        />
                    </g>
                ) }

                {/* Hood */ }
                <circle cx="40" cy="27" r="17" fill="#1e293b" stroke="#0f172a" strokeWidth="1.5" />

                {/* Crimson headband */ }
                <path d="M23.5 23 Q40 19 56.5 23 L56 28 Q40 24.5 24 28 Z" fill="#dc2626" />
                <rect x="33" y="21.5" width="14" height="5" rx="1.5" fill="#cbd5e1" />
                <circle cx="36" cy="24" r="0.8" fill="#475569" />
                <circle cx="44" cy="24" r="0.8" fill="#475569" />

                {/* Skin slit for eyes */ }
                <path
                    d="M27 30 Q40 27.5 53 30 L52 36 Q40 38.5 28 36 Z"
                    fill="#fde68a"
                    stroke="#0f172a"
                    strokeWidth="0.8"
                />

                { isSulking ? (
                    <g className="ninja-eyes-sad">
                        <path
                            d="M31 33.5 Q34 31 37 33.5"
                            stroke="#1e293b"
                            strokeWidth="2"
                            strokeLinecap="round"
                            fill="none"
                        />
                        <path
                            d="M43 33.5 Q46 31 49 33.5"
                            stroke="#1e293b"
                            strokeWidth="2"
                            strokeLinecap="round"
                            fill="none"
                        />
                        <path
                            d="M34 35.5 C34 38, 32 39.5, 34 40.5 C36 39.5, 34 38, 34 35.5 Z"
                            fill="#38bdf8"
                        />
                    </g>
                ) : (
                    <g className="ninja-eyes-sneak">
                        <ellipse cx="34.5" cy="33" rx="2.8" ry="2.2" fill="#0f172a" />
                        <ellipse cx="45.5" cy="33" rx="2.8" ry="2.2" fill="#0f172a" />
                        <circle cx="35.3" cy="32.3" r="0.9" fill="#ffffff" />
                        <circle cx="46.3" cy="32.3" r="0.9" fill="#ffffff" />
                        <path d="M30 30.2 L38 31.4" stroke="#0f172a" strokeWidth="1.4" />
                        <path d="M50 30.2 L42 31.4" stroke="#0f172a" strokeWidth="1.4" />
                    </g>
                ) }

                {/* Gloomy vertical sulk lines above bowed head */ }
                { isSulking && (
                    <g className="ninja-sulk-lines" stroke="#64748b" strokeWidth="1.8" strokeLinecap="round">
                        <line x1="29" y1="6" x2="29" y2="14" />
                        <line x1="36" y1="3" x2="36" y2="12" />
                        <line x1="44" y1="4" x2="44" y2="13" />
                        <line x1="51" y1="7" x2="51" y2="14" />
                    </g>
                ) }
            </g>
        </svg>
    );
};

/**
 * Global playful Easter egg that periodically animates a sneaky ninja across
 * random viewport positions with non-repeating entrance/exit animations.
 * Clicking the ninja reveals a sulking face-down prompt linking to Syndicate Ledger;
 * declining sends the sad ninja trudging to the nearest corner to vanish.
 */
const SneakyNinja = ( {
    initialDelayRange = DEFAULT_INITIAL_DELAY_RANGE,
    reappearDelayRange = DEFAULT_REAPPEAR_DELAY_RANGE,
    visibleDurationRange = DEFAULT_VISIBLE_DURATION_RANGE,
    walkDurationMs = 2200,
} ) => {
    const [ initialMin, initialMax ] = initialDelayRange;
    const [ reappearMin, reappearMax ] = reappearDelayRange;
    const [ visibleMin, visibleMax ] = visibleDurationRange;

    const [ phase, setPhase ] = useState( 'hidden' );
    const [ spot, setSpot ] = useState( { xPct: 50, yPct: 50 } );
    const [ animation, setAnimation ] = useState( '' );
    const [ visibleMs, setVisibleMs ] = useState( 3400 );
    const [ stealthOpacity, setStealthOpacity ] = useState( 1 );
    const [ scrollDrift, setScrollDrift ] = useState( { deltaY: 0, scrollFade: 1 } );
    const [ walkVector, setWalkVector ] = useState( {
        corner: 'bottom-right',
        dxPx: 0,
        dyPx: 0,
        facing: 'right',
    } );

    const timerRef = useRef( null );
    const prevAnimRef = useRef( '' );
    const spawnScrollYRef = useRef( 0 );
    const dialogRef = useRef( null );
    const yesRef = useRef( null );
    const titleId = useId();

    const clearTimer = useCallback( () => {
        if ( timerRef.current ) {
            clearTimeout( timerRef.current );
            timerRef.current = null;
        }
    }, [] );

    const scheduleSpawnRef = useRef( null );

    const spawnNinja = useCallback( () => {
        const nextAnim = pickNextAnimation( prevAnimRef.current );
        prevAnimRef.current = nextAnim;
        const duration = randomInRange( [ visibleMin, visibleMax ], Math.random );
        const nextSpot = pickRandomSpot( Math.random );
        const nextOpacity = pickStealthOpacity( Math.random );

        spawnScrollYRef.current = window.scrollY || 0;
        setScrollDrift( { deltaY: 0, scrollFade: 1 } );
        setAnimation( nextAnim );
        setSpot( nextSpot );
        setStealthOpacity( nextOpacity );
        setVisibleMs( duration );
        setPhase( 'sneaking' );

        timerRef.current = setTimeout( () => {
            setPhase( 'hidden' );
            scheduleSpawnRef.current( reappearMin, reappearMax );
        }, duration );
    }, [ reappearMax, reappearMin, visibleMax, visibleMin ] );

    const scheduleSpawn = useCallback(
        ( min, max ) => {
            clearTimer();
            const delay = pickSporadicDelay( [ min, max ], Math.random );
            timerRef.current = setTimeout( () => {
                spawnNinja();
            }, delay );
        },
        [ clearTimer, spawnNinja ]
    );

    scheduleSpawnRef.current = scheduleSpawn;

    useEffect( () => {
        scheduleSpawn( initialMin, initialMax );
        return () => clearTimer();
    }, [ clearTimer, initialMax, initialMin, scheduleSpawn ] );

    useEffect( () => {
        if ( phase !== 'sneaking' ) return undefined;

        const handleScroll = () => {
            const drift = computeScrollDrift(
                spot.yPct,
                spawnScrollYRef.current,
                window.scrollY || 0,
                window.innerHeight
            );

            if ( drift.isLost ) {
                clearTimer();
                setScrollDrift( { deltaY: 0, scrollFade: 1 } );
                setPhase( 'hidden' );
                scheduleSpawn( reappearMin, reappearMax );
                return;
            }

            setScrollDrift( { deltaY: drift.deltaY, scrollFade: drift.scrollFade } );
        };

        window.addEventListener( 'scroll', handleScroll, { passive: true } );
        return () => {
            window.removeEventListener( 'scroll', handleScroll );
        };
    }, [ clearTimer, phase, reappearMax, reappearMin, scheduleSpawn, spot.yPct ] );

    const handleCatch = useCallback( () => {
        clearTimer();
        const drift = computeScrollDrift(
            spot.yPct,
            spawnScrollYRef.current,
            window.scrollY || 0,
            window.innerHeight
        );
        setSpot( ( prev ) => ( { ...prev, yPct: drift.effectiveYPct } ) );
        setScrollDrift( { deltaY: 0, scrollFade: 1 } );
        setPhase( 'caught' );
    }, [ clearTimer, spot.yPct ] );

    const handleNo = useCallback( () => {
        clearTimer();
        const nextWalk = computeNearestCornerWalk(
            spot.xPct,
            spot.yPct,
            window.innerWidth,
            window.innerHeight
        );
        setWalkVector( nextWalk );
        setPhase( 'sulking-away' );

        timerRef.current = setTimeout( () => {
            setPhase( 'hidden' );
            scheduleSpawn( reappearMin, reappearMax );
        }, walkDurationMs );
    }, [ clearTimer, reappearMax, reappearMin, scheduleSpawn, spot.xPct, spot.yPct, walkDurationMs ] );

    const handleYes = useCallback( () => {
        clearTimer();
        setPhase( 'hidden' );
        scheduleSpawn( reappearMin, reappearMax );
    }, [ clearTimer, reappearMax, reappearMin, scheduleSpawn ] );

    useEffect( () => {
        if ( phase !== 'caught' ) return undefined;

        const dialogEl = dialogRef.current;
        if ( typeof dialogEl.show === 'function' ) {
            dialogEl.show();
        } else {
            dialogEl.setAttribute( 'open', '' );
        }
        yesRef.current?.focus();

        const onKeyDown = ( event ) => {
            if ( event.key === 'Escape' ) {
                handleNo();
            }
        };
        window.addEventListener( 'keydown', onKeyDown );
        return () => {
            window.removeEventListener( 'keydown', onKeyDown );
        };
    }, [ handleNo, phase ] );

    if ( phase === 'hidden' ) {
        return null;
    }

    const isSneaking = phase === 'sneaking';
    const isCaught = phase === 'caught';
    const isSulkingAway = phase === 'sulking-away';
    const mood = isCaught || isSulkingAway ? 'sulking' : 'sneaky';
    const bubbleHorizontal = spot.xPct > 55 ? 'is-left' : 'is-right';
    const bubbleVertical = spot.yPct > 62 ? 'is-up' : 'is-down';

    const anchorStyle = {
        '--ninja-x': `${ spot.xPct }%`,
        '--ninja-y': `${ spot.yPct }%`,
        '--ninja-visible-ms': `${ visibleMs }ms`,
        '--ninja-stealth-opacity': String( stealthOpacity ),
        '--ninja-scroll-y': `${ scrollDrift.deltaY }px`,
        '--ninja-scroll-fade': String( scrollDrift.scrollFade ),
        '--ninja-walk-ms': `${ walkDurationMs }ms`,
        '--ninja-walk-x': `${ walkVector.dxPx }px`,
        '--ninja-walk-y': `${ walkVector.dyPx }px`,
    };

    const actorClassName = [
        'sneaky-ninja-actor',
        isSneaking ? `anim-${ animation }` : '',
        isCaught ? 'is-caught' : '',
        isSulkingAway ? `is-sulking-away facing-${ walkVector.facing }` : '',
    ]
        .filter( Boolean )
        .join( ' ' );

    return (
        <div className="sneaky-ninja-layer" data-phase={ phase }>
            <div
                className={ `sneaky-ninja-anchor${ isSneaking ? ' is-sneaking' : '' }${ isSulkingAway ? ' is-sulking-away' : '' }` }
                style={ anchorStyle }
                data-corner={ isSulkingAway ? walkVector.corner : undefined }
                data-animation={ animation }
                data-faded={ isSneaking && stealthOpacity < 0.55 ? 'true' : 'false' }
            >
                { phase === 'sneaking' ? (
                    <button
                        type="button"
                        className={ actorClassName }
                        onClick={ handleCatch }
                        aria-label="Catch the sneaky ninja"
                        title="Catch me if you can!"
                    >
                        <SneakyNinjaSvg mood={ mood } animation={ animation } isWalking={ false } />
                    </button>
                ) : (
                    <div className={ actorClassName } aria-hidden="true">
                        <SneakyNinjaSvg
                            mood={ mood }
                            animation={ animation }
                            isWalking={ isSulkingAway }
                        />
                    </div>
                ) }

                { isCaught && (
                    <dialog
                        ref={ dialogRef }
                        className={ `sneaky-ninja-dialog ${ bubbleHorizontal } ${ bubbleVertical }` }
                        aria-labelledby={ titleId }
                    >
                        <h2 id={ titleId } className="sneaky-ninja-message">
                            Ok, you&apos;ve got me, would you help me solve a crime?
                        </h2>
                        <div className="sneaky-ninja-actions">
                            <a
                                ref={ yesRef }
                                href={ SYNDICATE_LEDGER_URL }
                                className="sneaky-ninja-btn is-yes"
                                onClick={ handleYes }
                            >
                                Yes
                            </a>
                            <button
                                type="button"
                                className="sneaky-ninja-btn is-no"
                                onClick={ handleNo }
                            >
                                No
                            </button>
                        </div>
                    </dialog>
                ) }
            </div>
        </div>
    );
};

export default SneakyNinja;

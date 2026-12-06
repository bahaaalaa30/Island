import React from 'react';

type IconName =
    | 'sound-on'
    | 'sound-off'
    | 'cards'
    | 'gift'
    | 'lock'
    | 'sprout'
    | 'flame'
    | 'knife'
    | 'island'
    | 'medal'
    | 'sparkle'
    | 'moon'
    | 'sun'
    | 'rain'
    | 'drop'
    | 'meat'
    | 'bolt'
    | 'gear';

type IconProps = { name: IconName; size?: number; color?: string };

export function Icon({ name, size = 16, color }: IconProps) {
    const stroke = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
    const common = { width: size, height: size, viewBox: '0 0 24 24', fill: color || 'currentColor', 'aria-hidden': true, focusable: 'false' as const };
    switch (name) {
        case 'gear':
            return (
                <svg {...common}>
                    <circle cx="12" cy="12" r="3.1" {...stroke} />
                    <circle cx="12" cy="12" r="7.4" {...stroke} />
                    <path d="M12 2.4v2.2M12 19.4v2.2M4.3 12H2.1M21.9 12h-2.2M6.5 6.5L5 5M19 19l-1.5-1.5M17.5 6.5L19 5M5 19l1.5-1.5" {...stroke} />
                </svg>
            );
        case 'sound-on':
            return (
                <svg {...common}>
                    <path d="M3.6 9.3h2.9L10.6 5.6v12.8L6.5 14.7H3.6z" />
                    <path d="M14.1 8.7a4.7 4.7 0 0 1 0 6.6" {...stroke} />
                    <path d="M16.9 6a8.5 8.5 0 0 1 0 12" {...stroke} />
                </svg>
            );
        case 'sound-off':
            return (
                <svg {...common}>
                    <path d="M3.6 9.3h2.9L10.6 5.6v12.8L6.5 14.7H3.6z" />
                    <path d="M14.4 9.6l5 4.8M19.4 9.6l-5 4.8" {...stroke} />
                </svg>
            );
        case 'cards':
            return (
                <svg {...common}>
                    <rect x="5.2" y="3.4" width="13.6" height="17.2" rx="2.4" {...stroke} strokeWidth={1.6} />
                    <path d="M8.6 8.2h6.8M8.6 11.7h6.8M8.6 15.2h4.4" {...stroke} strokeWidth={1.5} />
                </svg>
            );
        case 'gift':
            return (
                <svg {...common}>
                    <path d="M4 10.6h7.2v3.1H4zM12.8 10.6H20v3.1h-7.2zM5 13.9h6.2v6.6H5zM12.8 13.9H19v6.6h-7.2z" />
                    <path d="M12 10.6c-1.3-3.1-3.1-4.3-4.5-3.4-1.3 1-.5 3.4 4.5 3.4zM12 10.6c1.3-3.1 3.1-4.3 4.5-3.4 1.3 1 .5 3.4-4.5 3.4z" />
                </svg>
            );
        case 'lock':
            return (
                <svg {...common}>
                    <rect x="5.6" y="10.4" width="12.8" height="9.4" rx="2.2" />
                    <path d="M8.6 10.4V8.1a3.4 3.4 0 0 1 6.8 0v2.3" {...stroke} strokeWidth={1.8} />
                </svg>
            );
        case 'sprout':
            return (
                <svg {...common}>
                    <path d="M12 20.8v-8.2" {...stroke} strokeWidth={1.8} />
                    <path d="M12 12.9c0-3.4-2.6-5.6-6-5.6 0 3.4 2.6 5.6 6 5.6zM12 12.9c0-3.4 2.6-5.6 6-5.6 0 3.4-2.6 5.6-6 5.6z" />
                </svg>
            );
        case 'flame':
            return (
                <svg {...common}>
                    <path d="M12 2.6c3.3 3.7 5.8 6.4 5.8 9.9A5.8 5.8 0 0 1 12 18.3a5.8 5.8 0 0 1-5.8-5.8c0-3.5 2.5-6.2 5.8-9.9z" />
                </svg>
            );
        case 'knife':
            return (
                <svg {...common}>
                    <path d="M20.6 3.4c-6.1 0-10.6 3.5-12.9 8.4l2.4 2.4c4.9-2.3 8.4-6.8 10.5-10.8z" />
                    <path d="M8.5 13.2l2.3 2.3-6.1 6.1-2.3-2.3z" />
                </svg>
            );
        case 'island':
            return (
                <svg {...common}>
                    <path d="M2.6 18.4c3-1.5 5.3 1 8.3 1s5.3-2.5 8.3-1" {...stroke} strokeWidth={1.7} />
                    <path d="M12 17.6c-3.4 0-5.4-1.3-5.4-3 0-1.9 2.4-3.4 5.4-3.4s5.4 1.5 5.4 3.4c0 1.7-2 3-5.4 3z" />
                    <path d="M12 11.2V7.2" {...stroke} strokeWidth={1.6} />
                    <path d="M12 7.4c1.4-1.4 3.2-1.6 4.4-1-.4 1.5-2 2.4-4.4 1zM12 7.4c-1.4-1.4-3.2-1.6-4.4-1 .4 1.5 2 2.4 4.4 1z" />
                </svg>
            );
        case 'medal':
            return (
                <svg {...common}>
                    <path d="M7.4 2.8h3.2l1.4 6h-4.2zM16.6 2.8h-3.2l-1.4 6h4.2z" opacity="0.7" />
                    <circle cx="12" cy="15.4" r="5.6" />
                </svg>
            );
        case 'moon':
            return (
                <svg {...common}>
                    <path d="M15.2 3.4a8.6 8.6 0 1 0 5.4 12.4A9.4 9.4 0 0 1 15.2 3.4z" />
                </svg>
            );
        case 'sun':
            return (
                <svg {...common}>
                    <circle cx="12" cy="12" r="4.6" />
                    <path d="M12 2.4v2.6M12 19v2.6M2.4 12h2.6M19 12h2.6M5.2 5.2l1.9 1.9M16.9 16.9l1.9 1.9M18.8 5.2l-1.9 1.9M7.1 16.9l-1.9 1.9" {...stroke} strokeWidth={1.6} />
                </svg>
            );
        case 'rain':
            return (
                <svg {...common}>
                    <path d="M7.2 13.6a4 4 0 0 1 .4-8 5.4 5.4 0 0 1 10.2 1.4 3.4 3.4 0 0 1-.6 6.6z" />
                    <path d="M8 17.2l-.9 2.4M12 17.2l-.9 2.4M16 17.2l-.9 2.4" {...stroke} strokeWidth={1.6} />
                </svg>
            );
        case 'drop':
            return (
                <svg {...common}>
                    <path d="M12 2.8c3.2 4 5.4 6.6 5.4 9.4A5.4 5.4 0 0 1 12 17.6a5.4 5.4 0 0 1-5.4-5.4c0-2.8 2.2-5.4 5.4-9.4z" />
                </svg>
            );
        case 'meat':
            return (
                <svg {...common}>
                    <path d="M15.6 3.4a5 5 0 0 1 3.5 8.5l-1.4 1.4-6.9-6.9 1.4-1.4a5 5 0 0 1 3.4-1.6z" />
                    <path d="M9.4 7.4l6.9 6.9-3.2 3.2a4.6 4.6 0 0 1-6.5 0l-.4-.4a4.6 4.6 0 0 1 0-6.5z" opacity="0.75" />
                </svg>
            );
        case 'bolt':
            return (
                <svg {...common}>
                    <path d="M13.6 2.4L5.4 13.4h5l-1.4 8.2 8.6-11.2h-5z" />
                </svg>
            );
        case 'sparkle':
            return (
                <svg {...common}>
                    <path d="M12 2.4l2 5.8 5.8 2-5.8 2-2 5.8-2-5.8-5.8-2 5.8-2z" />
                </svg>
            );
        default:
            return null;
    }
}

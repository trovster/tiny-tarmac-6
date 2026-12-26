import { ArrowDown02Icon, ArrowLeft01Icon, ArrowRight01Icon, ArrowUp02Icon, HandIcon, PauseIcon, PlayIcon, RefreshIcon, VolumeHighIcon, VolumeMute02Icon } from '@hugeicons/core-free-icons'

type Icon = readonly (readonly [string, { readonly [key: string]: string | number }])[]
/** Hugeicons are `[tag, attributes][]` trees: render one to an inline SVG string that inherits `currentColor` and the font size. */
const svg = (icon: Icon) =>
  `<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" aria-hidden="true" focusable="false">${icon
    .map(([tag, attrs]) => `<${tag} ${Object.entries(attrs).filter(([k]) => k !== 'key').map(([k, v]) => `${k.replace(/[A-Z]/g, c => '-' + c.toLowerCase())}="${v}"`).join(' ')}/>`)
    .join('')}</svg>`

export const icons = {
  pause: svg(PauseIcon), play: svg(PlayIcon), sound: svg(VolumeHighIcon), muted: svg(VolumeMute02Icon), reset: svg(RefreshIcon),
  left: svg(ArrowLeft01Icon), right: svg(ArrowRight01Icon), up: svg(ArrowUp02Icon), down: svg(ArrowDown02Icon), handbrake: svg(HandIcon),
  star: '<svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true"><path fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="m12 2.8 2.9 5.9 6.5.9-4.7 4.6 1.1 6.4L12 17.5l-5.8 3.1 1.1-6.4-4.7-4.6 6.5-.9z"/></svg>',
  lock: '<svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.6" d="M7 11V8a5 5 0 0 1 10 0v3"/><rect x="4" y="10.5" width="16" height="11" rx="2" fill="currentColor"/></svg>',
  // The animals, face on.
  lion: '<svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true"><path fill="#a4551d" d="m12 0 2.800 2.300 3.600-.6 1.200 3.400 3.300 1.500-.7 3.600 1.800 3.100-2.500 2.600-.1 3.700-3.500.9-1.900 3.100L12 22.300l-4 1.300-1.900-3.100-3.500-.9-.1-3.700L0 13.300l1.800-3.100-.7-3.600 3.300-1.500 1.200-3.400 3.600.6z"/><circle cx="12" cy="12" r="7" fill="#f0b548"/><path fill="#fff1cd" d="M8.500 14.500h7v3a3.500 3.500 0 0 1-7 0z"/><path fill="#2f2430" d="M10.200 13.200h3.600L12 15.400zM8.200 9.200h1.900v2.200H8.200zM13.900 9.200h1.900v2.200h-1.900z"/></svg>',
  elephant: '<svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true"><path fill="#7e899c" d="M0 8a5 6 0 0 1 9-3v10a5 6 0 0 1-9-3zM24 8a5 6 0 0 0-9-3v10a5 6 0 0 0 9-3z"/><path fill="#a9b4c6" d="M6 8a6 6 0 0 1 12 0v5q0 3-3.400 4v5.500a2.600 2 0 0 1-5.200 0V17Q6 16 6 13z"/><path fill="#fff" d="M6.500 15.500l2.300 1.200-1.600 4zM17.500 15.500l-2.300 1.200 1.600 4z"/><path fill="#2f2430" d="M8.200 9h1.900v2.200H8.200zM13.900 9h1.900v2.200h-1.900z"/></svg>',
  giraffe: '<svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true"><path fill="none" stroke="#9f5a24" stroke-width="2.200" stroke-linecap="round" d="M9 6V2M15 6V2"/><path fill="#d99f3a" d="M1 7l6-1v4zM23 7l-6-1v4z"/><path fill="#f5cc63" d="M6 6q6-4 12 0v6l-1.500 8a4.500 4 0 0 1-9 0L6 12z"/><path fill="#ffe9b0" d="M7.300 17h9.400l-.4 3.500a4.300 3.500 0 0 1-8.600 0z"/><path fill="#9f5a24" d="m10.500 5.500 3 0 .6 2.500-2 1.500-2.200-1.400zM6.800 12.500l2 .8.200 2.200-1.600.4z"/><path fill="#2f2430" d="M7.500 9h1.900v2.200H7.500zM14.600 9h1.900v2.200h-1.900zM9.800 19h1.200v1.200H9.800zM13 19h1.200v1.200H13z"/></svg>',
}

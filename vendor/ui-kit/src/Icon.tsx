import type { ReactNode } from 'react';

export type IconName =
  | 'overview'
  | 'users'
  | 'clients'
  | 'roles'
  | 'sessions'
  | 'audit'
  | 'calendar'
  | 'search'
  | 'close'
  | 'chevronRight'
  | 'chevronsRight'
  | 'chevronDown'
  | 'chevronsDown'
  | 'chevronsUp'
  | 'arrowLeftRight'
  | 'check'
  | 'copy'
  | 'x'
  | 'menu'
  | 'logout'
  | 'download'
  | 'upload'
  | 'images'
  | 'mail'
  | 'pencil'
  | 'filter'
  | 'settings'
  | 'alert'
  | 'key'
  | 'keySpark'
  | 'dice'
  | 'user'
  | 'building'
  | 'refresh'
  | 'more'
  | 'lock'
  | 'globe'
  | 'shield'
  | 'certificate'
  | 'link'
  | 'clock'
  | 'sun'
  | 'moon'
  | 'plus'
  | 'eye'
  | 'eyeOff'
  | 'trash'
  | 'login'
  | 'expand';

const paths: Record<IconName, ReactNode> = {
  plus: <path d="M5 12h14M12 5v14" />,
  eye: (
    <>
      <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  eyeOff: <path d="M3 3l18 18M9 5.4A10 10 0 0 1 12 5c7 0 10 7 10 7s-.9 2.2-3.1 4M6.1 6.9A15.4 15.4 0 0 0 2 12s3 7 10 7a10 10 0 0 0 4.7-1.1M9.9 9.9a3 3 0 0 0 4.2 4.2" />,
  trash: <path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7" />,
  login: <path d="M14 5h5v14h-5M9 8l4 4-4 4M3 12h10" />,
  settings: (
    <>
      <path d="m10 3-.6 2.4-2 .9-2.2-1.2-2 3.5 1.8 1.7v2.4l-1.8 1.7 2 3.5 2.2-1.2 2 .9L10 20h4l.6-2.4 2-.9 2.2 1.2 2-3.5-1.8-1.7v-2.4l1.8-1.7-2-3.5-2.2 1.2-2-.9L14 3z" />
      <circle cx="12" cy="11.5" r="3" />
    </>
  ),
  overview: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="2" />
      <rect x="14" y="3" width="7" height="7" rx="2" />
      <rect x="3" y="14" width="7" height="7" rx="2" />
      <rect x="14" y="14" width="7" height="7" rx="2" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3.5 20v-1.4A5.6 5.6 0 0 1 9 13h0a5.6 5.6 0 0 1 5.5 5.6V20" />
      <path d="M16 5.4a3.2 3.2 0 0 1 0 6.2M17.5 14.2a5.6 5.6 0 0 1 3 5V20" />
    </>
  ),
  clients: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="3" />
      <path d="M3 9h18M7 6.5h.01M10 6.5h.01" />
      <path d="M8 13h8M8 16.5h5" />
    </>
  ),
  roles: (
    <>
      <path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6l8-3Z" />
      <path d="m8.5 12 2.5 2.5 4.5-5" />
    </>
  ),
  sessions: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.5 2" />
    </>
  ),
  audit: (
    <>
      <path d="M6 3h9l4 4v14H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
      <path d="M14 3v5h5M8 12h8M8 16h6" />
    </>
  ),
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="3" />
      <path d="M7 3v4m10-4v4M3 10h18m-13 5h2m4 0h2" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4 4" />
    </>
  ),
  close: <path d="m6 6 12 12M6 18 18 6" />,
  chevronRight: <path d="m9 5 7 7-7 7" />,
  chevronsRight: <path d="m5 6 6 6-6 6m7-12 6 6-6 6" />,
  chevronDown: <path d="m5 9 7 7 7-7" />,
  // Навигация по дереву по образцу обозревателя решений Visual Studio.
  chevronsDown: <path d="m6 5 6 6 6-6M6 12l6 6 6-6" />,
  chevronsUp: <path d="m6 19 6-6 6 6M6 12l6-6 6 6" />,
  arrowLeftRight: <path d="M3 12h18M8 7l-5 5 5 5M16 7l5 5-5 5" />,
  check: <path d="m5 12 4.5 4.5L19 7" />,
  copy: (
    <>
      <rect x="8" y="8" width="12" height="12" rx="2" />
      <path d="M16 5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2" />
    </>
  ),
  x: <path d="m7 7 10 10M17 7 7 17" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  logout: (
    <>
      <path d="M10 5H5v14h5" />
      <path d="M14 8l4 4-4 4M8 12h10" />
    </>
  ),
  download: (
    <>
      <path d="M12 4v11M8 11l4 4 4-4" />
      <path d="M5 20h14" />
    </>
  ),
  upload: (
    <>
      <path d="M12 15V4m-4 4 4-4 4 4" />
      <path d="M5 20h14" />
    </>
  ),
  images: (
    <>
      <rect x="3" y="6" width="14" height="14" rx="2" />
      <path d="M7 3h12a2 2 0 0 1 2 2v12M3 16l4-4 3 3 2-2 5 5" />
      <circle cx="12" cy="10" r="1" />
    </>
  ),
  mail: (
    <>
      <rect x="2.5" y="4.5" width="19" height="15" rx="2.5" />
      <path d="m3.5 6 8.5 6.5L20.5 6" />
    </>
  ),
  pencil: <path d="M4 20l1-5L16 4a2.1 2.1 0 0 1 3 3L8 18l-4 2Zm10-14 3 3" />,
  filter: <path d="M3 5h18l-7 8v5l-4 2v-7L3 5Z" />,
  alert: (
    <>
      <path d="M12 3 2.8 20h18.4L12 3Z" />
      <path d="M12 9v5M12 17h.01" />
    </>
  ),
  key: (
    <>
      <circle cx="8" cy="8" r="4" />
      <path d="m11 11 8 8M16 16l2-2M18 18l2-2" />
    </>
  ),
  keySpark: (
    <>
      <path d="M12.5 13.5A5.5 5.5 0 1 0 10 11L3 18v3h4v-3h3v-2Z" />
      <circle cx="16" cy="7" r=".9" />
      <path d="M5.5 2c.4 2.4 1.1 3.1 3.5 3.5C6.6 5.9 5.9 6.6 5.5 9 5.1 6.6 4.4 5.9 2 5.5 4.4 5.1 5.1 4.4 5.5 2Z" />
    </>
  ),
  dice: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="3.5" />
      <g fill="currentColor" stroke="none">
        <circle cx="7.5" cy="7.5" r="1.5" />
        <circle cx="16.5" cy="7.5" r="1.5" />
        <circle cx="12" cy="12" r="1.5" />
        <circle cx="7.5" cy="16.5" r="1.5" />
        <circle cx="16.5" cy="16.5" r="1.5" />
      </g>
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20v-1.5A6.5 6.5 0 0 1 11.5 12h1A6.5 6.5 0 0 1 19 18.5V20" />
    </>
  ),
  building: (
    <>
      <path d="M4 21V5l7-3v19M11 21h9V9l-9-4" />
      <path d="M7 8h1M7 12h1M7 16h1M14 10h2M14 14h2M14 18h2" />
    </>
  ),
  refresh: (
    <>
      <path d="M20 11a8 8 0 0 0-14-5L3 9" />
      <path d="M3 4v5h5M4 13a8 8 0 0 0 14 5l3-3" />
      <path d="M21 20v-5h-5" />
    </>
  ),
  more: (
    <>
      <circle cx="5" cy="12" r="1.4" />
      <circle cx="12" cy="12" r="1.4" />
      <circle cx="19" cy="12" r="1.4" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="10" width="14" height="11" rx="3" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18" />
    </>
  ),
  shield: (
    <>
      <path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6l8-3Z" />
      <path d="M12 8v5M12 16h.01" />
    </>
  ),
  certificate: (
    <>
      <path d="M10 20H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v5M7 8h9M7 12h4" />
      <circle cx="16.5" cy="15" r="3.5" />
      <path d="m14 17.5-1 4 3.5-1.5 3.5 1.5-1-4" />
    </>
  ),
  link: <path d="M10 14l4-4M10 6.5l2.5-2.5a5 5 0 0 1 7 7L17 13.5M7 10.5 4.5 13a5 5 0 0 0 7 7l2.5-2.5" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42m0-14.14-1.42 1.42m-11.3 11.3-1.42 1.42" />
    </>
  ),
  moon: <path d="M20.9 13.35A9 9 0 0 1 10.65 3.1a9 9 0 1 0 10.25 10.25Z" />,
  // Полый квадрат по образцу кнопки развёртывания окна Windows.
  expand: <rect x="4.5" y="4.5" width="15" height="15" rx="1.5" />,
};

export function Icon({ name, size = 18, className }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {paths[name]}
    </svg>
  );
}

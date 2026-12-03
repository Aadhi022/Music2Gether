import type { ReactNode, SVGProps } from "react";
import { cn } from "../lib/utils";

type IconName =
  | "home"
  | "library"
  | "user"
  | "users"
  | "settings"
  | "search"
  | "play"
  | "pause"
  | "skipBack"
  | "skipForward"
  | "volume"
  | "volumeOff"
  | "heart"
  | "plus"
  | "close"
  | "check"
  | "chevronDown"
  | "chevronLeft"
  | "chevronRight"
  | "arrowRight"
  | "arrowLeft"
  | "arrowUpRight"
  | "share"
  | "copy"
  | "link"
  | "external"
  | "music"
  | "sparkles"
  | "logout"
  | "trash"
  | "edit"
  | "google"
  | "mail"
  | "lock"
  | "eye"
  | "eyeOff"
  | "shuffle"
  | "list"
  | "message"
  | "globe"
  | "pin"
  | "crown"
  | "menu"
  | "download"
  | "twitter"
  | "whatsapp"
  | "facebook"
  | "telegram"
  | "send"
  | "clock"
  | "headphones"
  | "wifi"
  | "shield"
  | "moon"
  | "sun"
  | "monitor"
  | "bell"
  | "help"
  | "queue"
  | "more"
  | "quote"
  | "star"
  | "zap"
  | "smile"
  | "camera"
  | "gauge"
  | "radio"
  | "disc"
  | "refresh"
  | "sliders"
  | "flag"
  | "compass"
  | "calendar";

const ICONS: Record<IconName, ReactNode> = {
  home: (
    <>
      <path d="M3 10.8 12 3l9 7.8" />
      <path d="M5.5 9.2V20a1 1 0 0 0 1 1H9v-6.2h6V21h2.5a1 1 0 0 0 1-1V9.2" />
    </>
  ),
  library: (
    <>
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
      <path d="M8.5 7h8" />
      <path d="M8.5 11h6" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4.5 21c0-4 3.3-6.4 7.5-6.4s7.5 2.4 7.5 6.4" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="8" r="3.4" />
      <path d="M2.8 20.2c0-3.4 2.8-5.6 6.2-5.6s6.2 2.2 6.2 5.6" />
      <path d="M16.2 5.2a3.4 3.4 0 0 1 0 6.4" />
      <path d="M18 14.9c2.2.5 3.6 2.2 3.6 4.5" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3.1" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9c.14.38.44.7.81.91H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.6-3.6" />
    </>
  ),
  play: <path d="M8 4.8c0-.8.9-1.3 1.6-.9l10 6.9c.6.4.6 1.4 0 1.8l-10 6.9c-.7.4-1.6-.1-1.6-.9z" fill="currentColor" stroke="none" />,
  pause: (
    <>
      <rect x="6.5" y="4" width="4" height="16" rx="1.2" fill="currentColor" stroke="none" />
      <rect x="13.5" y="4" width="4" height="16" rx="1.2" fill="currentColor" stroke="none" />
    </>
  ),
  skipBack: (
    <>
      <path d="M18.4 5.2v13.6L8.8 12z" fill="currentColor" stroke="none" />
      <rect x="4" y="4.5" width="2.4" height="15" rx="1.1" fill="currentColor" stroke="none" />
    </>
  ),
  skipForward: (
    <>
      <path d="M5.6 5.2v13.6L15.2 12z" fill="currentColor" stroke="none" />
      <rect x="17.6" y="4.5" width="2.4" height="15" rx="1.1" fill="currentColor" stroke="none" />
    </>
  ),
  volume: (
    <>
      <path d="M4 9.5h3l4.5-3.8c.6-.5 1.5-.1 1.5.7v11.2c0 .8-.9 1.2-1.5.7L7 14.5H4z" />
      <path d="M16 9a4.5 4.5 0 0 1 0 6" />
      <path d="M18.6 6.4a8 8 0 0 1 0 11.2" />
    </>
  ),
  volumeOff: (
    <>
      <path d="M4 9.5h3l4.5-3.8c.6-.5 1.5-.1 1.5.7v11.2c0 .8-.9 1.2-1.5.7L7 14.5H4z" />
      <path d="m16.5 9.5 4 5" />
      <path d="m20.5 9.5-4 5" />
    </>
  ),
  heart: <path d="M12 20.4S3.6 15.6 3.6 9.4A4.6 4.6 0 0 1 8.2 4.8c1.7 0 3 .9 3.8 2.1.8-1.2 2.1-2.1 3.8-2.1a4.6 4.6 0 0 1 4.6 4.6c0 6.2-8.4 11-8.4 11z" />,
  plus: (
    <>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </>
  ),
  close: (
    <>
      <path d="m6 6 12 12" />
      <path d="M18 6 6 18" />
    </>
  ),
  check: <path d="m4.5 12.5 4.5 4.5L19.5 6.5" />,
  chevronDown: <path d="m6 9.5 6 6 6-6" />,
  chevronLeft: <path d="m14.5 5.5-7 6.5 7 6.5" />,
  chevronRight: <path d="m9.5 5.5 7 6.5-7 6.5" />,
  arrowRight: (
    <>
      <path d="M4 12h15" />
      <path d="m13 6 6 6-6 6" />
    </>
  ),
  arrowLeft: (
    <>
      <path d="M20 12H5" />
      <path d="m11 6-6 6 6 6" />
    </>
  ),
  arrowUpRight: (
    <>
      <path d="M7 17 17 7" />
      <path d="M8 7h9v9" />
    </>
  ),
  share: (
    <>
      <circle cx="18" cy="5.5" r="2.6" />
      <circle cx="6" cy="12" r="2.6" />
      <circle cx="18" cy="18.5" r="2.6" />
      <path d="m8.3 10.7 7.4-3.9" />
      <path d="m8.3 13.3 7.4 3.9" />
    </>
  ),
  copy: (
    <>
      <rect x="9" y="9" width="11" height="11" rx="2.4" />
      <path d="M15 5.5A1.5 1.5 0 0 0 13.5 4h-7A2.5 2.5 0 0 0 4 6.5v7A1.5 1.5 0 0 0 5.5 15" />
    </>
  ),
  link: (
    <>
      <path d="M10.5 13.5a4.2 4.2 0 0 0 6 0l2.4-2.4a4.2 4.2 0 0 0-6-6l-1.4 1.4" />
      <path d="M13.5 10.5a4.2 4.2 0 0 0-6 0l-2.4 2.4a4.2 4.2 0 0 0 6 6l1.4-1.4" />
    </>
  ),
  external: (
    <>
      <path d="M13.5 4H20v6.5" />
      <path d="m20 4-8.5 8.5" />
      <path d="M18 14.5V19a1.5 1.5 0 0 1-1.5 1.5H5.5A1.5 1.5 0 0 1 4 19V8a1.5 1.5 0 0 1 1.5-1.5H10" />
    </>
  ),
  music: (
    <>
      <path d="M9 18V6.5l10-2v11" />
      <circle cx="6.5" cy="18" r="2.5" />
      <circle cx="16.5" cy="15.5" r="2.5" />
    </>
  ),
  sparkles: (
    <>
      <path d="M12 3.5 13.7 9l5.5 1.7-5.5 1.7L12 18l-1.7-5.6L4.8 10.7 10.3 9z" />
      <path d="M18.5 15.5 19.2 18l2.3.8-2.3.8-.7 2.4-.7-2.4-2.3-.8 2.3-.8z" />
    </>
  ),
  logout: (
    <>
      <path d="M14.5 20H6.5A2.5 2.5 0 0 1 4 17.5v-11A2.5 2.5 0 0 1 6.5 4h8" />
      <path d="M17 8.5 20.5 12 17 15.5" />
      <path d="M10 12h10" />
    </>
  ),
  trash: (
    <>
      <path d="M4.5 7h15" />
      <path d="M9 7V4.8c0-.5.4-.8.8-.8h4.4c.4 0 .8.3.8.8V7" />
      <path d="m6.5 7 .8 12.2c0 .9.8 1.6 1.7 1.6h6c.9 0 1.7-.7 1.7-1.6L17.5 7" />
      <path d="M10.5 11v6" />
      <path d="M13.5 11v6" />
    </>
  ),
  edit: (
    <>
      <path d="M4 20h4l10.5-10.5a2.6 2.6 0 0 0-3.7-3.7L4.3 16.3 4 20z" />
      <path d="m13.5 7.5 3 3" />
    </>
  ),
  google: (
    <>
      <path fill="#4285F4" stroke="none" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z" />
      <path fill="#34A853" stroke="none" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.52H2.18v2.84A11 11 0 0 0 12 23z" />
      <path fill="#FBBC05" stroke="none" d="M5.84 14.11a6.6 6.6 0 0 1 0-4.22V7.05H2.18a11 11 0 0 0 0 9.9l3.66-2.84z" />
      <path fill="#EA4335" stroke="none" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15A11 11 0 0 0 2.18 7.05l3.66 2.84C6.71 7.3 9.14 5.38 12 5.38z" />
    </>
  ),
  mail: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <path d="m4 7 8 6 8-6" />
    </>
  ),
  lock: (
    <>
      <rect x="4.5" y="10" width="15" height="10.5" rx="2.5" />
      <path d="M8 10V7.5a4 4 0 0 1 8 0V10" />
      <path d="M12 14v2.5" />
    </>
  ),
  eye: (
    <>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  eyeOff: (
    <>
      <path d="M3 3l18 18" />
      <path d="M10.6 6C11.05 5.9 11.5 5.85 12 5.85c6 0 9.5 6.15 9.5 6.15a16 16 0 0 1-3 3.7" />
      <path d="M6.3 7.5A16.6 16.6 0 0 0 2.5 12S6 18.15 12 18.15c1.6 0 3-.45 4.2-1.1" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
    </>
  ),
  shuffle: (
    <>
      <path d="M3 7h3.5c4.5 0 6.5 10 11 10H21" />
      <path d="M3 17h3.5c1.6 0 3-1.4 4.3-3.1" />
      <path d="M13.2 10.1C14.4 8.4 15.6 7 17.5 7H21" />
      <path d="m18 4 .2 3 3 .2" />
      <path d="m18 20 .2-3 3-.2" />
    </>
  ),
  list: (
    <>
      <path d="M8 6h13" />
      <path d="M8 12h13" />
      <path d="M8 18h13" />
      <circle cx="3.6" cy="6" r="1.1" fill="currentColor" stroke="none" />
      <circle cx="3.6" cy="12" r="1.1" fill="currentColor" stroke="none" />
      <circle cx="3.6" cy="18" r="1.1" fill="currentColor" stroke="none" />
    </>
  ),
  message: (
    <>
      <path d="M20.5 11.5a8.2 8.2 0 0 1-8.5 8.2 9 9 0 0 1-3.5-.7L4 20l1-4.2a8 8 0 0 1-1.5-4.7A8.3 8.3 0 0 1 12 3.3a8.3 8.3 0 0 1 8.5 8.2z" />
      <path d="M8.5 10.5h7" />
      <path d="M8.5 14h4" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18" />
      <path d="M12 3a15 15 0 0 1 0 18" />
      <path d="M12 3a15 15 0 0 0 0 18" />
    </>
  ),
  pin: (
    <>
      <path d="M12 21s7-6.1 7-11.2A7 7 0 0 0 5 9.8C5 14.9 12 21 12 21z" />
      <circle cx="12" cy="9.6" r="2.5" />
    </>
  ),
  crown: (
    <>
      <path d="M3.5 8.5 7 11l3-5.5L12 9l2-3.5L17 11l3.5-2.5-1.7 10H5.2z" />
      <path d="M5.5 21h13" />
    </>
  ),
  menu: (
    <>
      <path d="M4 7h16" />
      <path d="M4 12h16" />
      <path d="M4 17h16" />
    </>
  ),
  download: (
    <>
      <path d="M12 3.5v11" />
      <path d="m7.5 10.5 4.5 4.5 4.5-4.5" />
      <path d="M4 19.5h16" />
    </>
  ),
  twitter: <path d="M3.5 3.5h4.2l5 6.7 5.7-6.7h2.1l-6.9 8 7.3 9h-4.2l-5.3-7-6 7H2.2l7.4-8.6z" fill="currentColor" stroke="none" />,
  whatsapp: (
    <>
      <path d="M20.5 11.7a8.4 8.4 0 0 1-12.4 7.4L3.5 20.5l1.4-4.5a8.4 8.4 0 1 1 15.6-4.3z" />
      <path d="M8.7 8c.3-.6 1.2-.6 1.4-.1l.7 1.5c.1.3 0 .6-.2.8l-.6.6a6 6 0 0 0 3.2 3.2l.6-.6c.2-.2.5-.3.8-.2l1.5.7c.5.2.5 1.1-.1 1.4-2.8 1.5-7.9-3.6-6.4-6.4z" />
    </>
  ),
  facebook: <path d="M14.5 21v-7.6h2.6l.4-3h-3V8.5c0-.9.3-1.5 1.6-1.5h1.5V4.3c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1v2.1H8.5v3h2.7V21z" fill="currentColor" stroke="none" />,
  telegram: (
    <>
      <path d="M21.3 4.3 2.9 11.4c-.9.3-.9 1.5.1 1.7l4.5 1.2 1.7 5.2c.2.7 1.1.9 1.6.3l2.4-2.6 4.6 3.4c.6.4 1.4.1 1.6-.6l3-14.5c.2-.9-.7-1.6-1.5-1.2z" />
      <path d="m8 14.2 9.5-6.6-7.4 8.1" />
    </>
  ),
  send: (
    <>
      <path d="M21 3 10.2 13.8" />
      <path d="M21 3l-6.6 18-3.2-7.8L3 10z" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5.3l3.5 2" />
    </>
  ),
  headphones: (
    <>
      <path d="M3.5 15v-3a8.5 8.5 0 0 1 17 0v3" />
      <rect x="3" y="13.5" width="4" height="7" rx="2" />
      <rect x="17" y="13.5" width="4" height="7" rx="2" />
    </>
  ),
  wifi: (
    <>
      <path d="M3 9a14 14 0 0 1 18 0" />
      <path d="M6.5 12.5a9 9 0 0 1 11 0" />
      <path d="M9.7 15.8a4.2 4.2 0 0 1 4.6 0" />
      <circle cx="12" cy="19" r="1.2" fill="currentColor" stroke="none" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3 4.5 6v5.5c0 4.7 3.2 7.6 7.5 9.5 4.3-1.9 7.5-4.8 7.5-9.5V6z" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  moon: <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.6 8.6 0 1 0 10.5 10.5z" />,
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2" />
      <path d="M12 19.5v2" />
      <path d="M2.5 12h2" />
      <path d="M19.5 12h2" />
      <path d="m5.2 5.2 1.4 1.4" />
      <path d="m17.4 17.4 1.4 1.4" />
      <path d="m18.8 5.2-1.4 1.4" />
      <path d="m6.6 17.4-1.4 1.4" />
    </>
  ),
  monitor: (
    <>
      <rect x="2.5" y="4" width="19" height="13" rx="2.5" />
      <path d="M9 21h6" />
      <path d="M12 17v4" />
    </>
  ),
  bell: (
    <>
      <path d="M18 9a6 6 0 0 0-12 0c0 6-2 7.5-2 7.5h16S18 15 18 9z" />
      <path d="M10 20a2.2 2.2 0 0 0 4 0" />
    </>
  ),
  help: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.4 9.2a2.7 2.7 0 0 1 5.2 1c0 1.7-2.6 2-2.6 3.5" />
      <circle cx="12" cy="17.3" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  queue: (
    <>
      <path d="M4 6h11" />
      <path d="M4 12h9" />
      <path d="M4 18h6" />
      <path d="M16 15V7.5l5-1v7" />
      <circle cx="14.5" cy="15.5" r="1.8" />
      <circle cx="19.5" cy="14" r="1.8" />
    </>
  ),
  more: (
    <>
      <circle cx="5" cy="12" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="19" cy="12" r="1.5" fill="currentColor" stroke="none" />
    </>
  ),
  quote: <path d="M9.5 6.5C6.7 7.4 5 9.4 5 12.2V18h5.4v-5.6H7.9c0-1.7.9-3 2.6-3.6zm9 0c-2.8.9-4.5 2.9-4.5 5.7V18h5.4v-5.6h-2.5c0-1.7.9-3 2.6-3.6z" fill="currentColor" stroke="none" />,
  star: <path d="m12 3 2.7 5.7 6.3.8-4.7 4.4 1.2 6.1-5.5-3-5.5 3 1.2-6.1L3 9.5l6.3-.8z" />,
  zap: <path d="M13.5 2 4 13.5h6L9.5 22 20 10h-6z" />,
  smile: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M8 14.5a4.6 4.6 0 0 0 8 0" />
      <circle cx="9" cy="9.5" r="1.1" fill="currentColor" stroke="none" />
      <circle cx="15" cy="9.5" r="1.1" fill="currentColor" stroke="none" />
    </>
  ),
  camera: (
    <>
      <path d="M3.5 8.5A2.5 2.5 0 0 1 6 6h1.7l1.2-2h6.2l1.2 2H18a2.5 2.5 0 0 1 2.5 2.5v8A2.5 2.5 0 0 1 18 19H6a2.5 2.5 0 0 1-2.5-2.5z" />
      <circle cx="12" cy="12.5" r="3.5" />
    </>
  ),
  gauge: (
    <>
      <path d="M4 18a9 9 0 1 1 16 0" />
      <path d="m12 13 4-4" />
      <circle cx="12" cy="14" r="1.4" fill="currentColor" stroke="none" />
    </>
  ),
  radio: (
    <>
      <circle cx="12" cy="12" r="2.4" />
      <path d="M7.8 7.8a6 6 0 0 0 0 8.4" />
      <path d="M16.2 7.8a6 6 0 0 1 0 8.4" />
      <path d="M4.9 4.9a10 10 0 0 0 0 14.2" />
      <path d="M19.1 4.9a10 10 0 0 1 0 14.2" />
    </>
  ),
  disc: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="2.5" />
      <path d="M12 3v3.5" />
      <path d="M12 17.5V21" />
    </>
  ),
  refresh: (
    <>
      <path d="M20 11a8 8 0 0 0-14.3-4.5L4 8.5" />
      <path d="M4 4v4.5h4.5" />
      <path d="M4 13a8 8 0 0 0 14.3 4.5L20 15.5" />
      <path d="M20 20v-4.5h-4.5" />
    </>
  ),
  sliders: (
    <>
      <path d="M4 6h9" />
      <path d="M17 6h3" />
      <circle cx="15" cy="6" r="2" />
      <path d="M4 12h3" />
      <path d="M11 12h9" />
      <circle cx="9" cy="12" r="2" />
      <path d="M4 18h9" />
      <path d="M17 18h3" />
      <circle cx="15" cy="18" r="2" />
    </>
  ),
  flag: (
    <>
      <path d="M5 21V4" />
      <path d="M5 4h11l-1.5 4L16 12H5" />
    </>
  ),
  compass: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m15.5 8.5-2 5.2-5.2 2 2-5.2z" />
    </>
  ),
  calendar: (
    <>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
      <path d="M3.5 9.5h17" />
      <path d="M8 3v4" />
      <path d="M16 3v4" />
    </>
  )
};

export type { IconName };

export function Icon({
  name,
  size = 20,
  className,
  title,
  ...rest
}: { name: IconName; size?: number; className?: string; title?: string } & Omit<SVGProps<SVGSVGElement>, "name">) {
  return (
    <svg
      className={cn("icon", `icon-${name}`, className)}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      focusable="false"
      {...rest}
    >
      {title ? <title>{title}</title> : null}
      {ICONS[name]}
    </svg>
  );
}

export function GoogleIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {ICONS.google}
    </svg>
  );
}

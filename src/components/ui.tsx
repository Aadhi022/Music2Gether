import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode
} from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { useStore } from "../lib/store";
import type { Room, Track } from "../lib/types";
import {
  cn,
  copyText,
  formatTime,
  initials,
  useTrackDuration
} from "../lib/utils";
import { Icon } from "./Icons";

export function Aurora({ variant = "light" }: { variant?: "light" | "deep" }) {
  return (
    <div className={cn("aurora", variant === "deep" && "aurora--deep")} aria-hidden="true">
      <span className="aurora__orb aurora__orb--1" />
      <span className="aurora__orb aurora__orb--2" />
      <span className="aurora__orb aurora__orb--3" />
      <span className="aurora__orb aurora__orb--4" />
      <span className="aurora__grain" />
    </div>
  );
}

export function Logo({
  to = "/home",
  size = "md",
  tone = "default"
}: {
  to?: string;
  size?: "sm" | "md" | "lg";
  tone?: "default" | "light";
}) {
  return (
    <Link to={to} className={cn("logo", `logo--${size}`, tone === "light" && "logo--light")} aria-label="Music2Gether home">
      <span className="logo__mark" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
      </span>
      <span className="logo__word">Music2Gether</span>
    </Link>
  );
}

export function Avatar({
  name,
  emoji,
  color,
  size = 40,
  isHost = false,
  className,
  title
}: {
  name: string;
  emoji?: string;
  color?: string;
  size?: number;
  isHost?: boolean;
  className?: string;
  title?: string;
}) {
  return (
    <span
      className={cn("avatar", className)}
      style={
        {
          width: size,
          height: size,
          background: color || "linear-gradient(135deg,#7c5cff,#22d3ee)",
          fontSize: Math.max(11, size * 0.44)
        } as CSSProperties
      }
      title={title ?? name}
      role="img"
      aria-label={name}
    >
      <span className="avatar__glyph">{emoji || initials(name)}</span>
      {isHost && (
        <span className="avatar__crown" aria-label="Host">
          <Icon name="crown" size={Math.max(9, size * 0.26)} />
        </span>
      )}
    </span>
  );
}

export function TrackArt({
  track,
  size = 56,
  playing = false,
  className,
  rounded
}: {
  track: Track;
  size?: number | string;
  playing?: boolean;
  className?: string;
  rounded?: number;
}) {
  return (
    <div
      className={cn("art", playing && "is-playing", className)}
      style={{
        width: size,
        height: size,
        background: `linear-gradient(145deg, ${track.cover.from}, ${track.cover.to})`,
        borderRadius: rounded ?? "inherit"
      } as CSSProperties}
      aria-hidden="true"
    >
      <span className="art__glyph" style={{ fontSize: typeof size === "number" ? Math.max(15, size * 0.4) : undefined }}>
        {track.cover.glyph}
      </span>
      <span className="art__shine" />
      {playing && <Equalizer className="art__eq" />}
    </div>
  );
}

export function Equalizer({ className, bars = 4 }: { className?: string; bars?: number }) {
  return (
    <span className={cn("eq", className)} aria-hidden="true">
      {Array.from({ length: bars }).map((_, index) => (
        <i key={index} style={{ animationDelay: `${index * 0.14}s` }} />
      ))}
    </span>
  );
}

export function ConnectionPill({
  latency,
  compact = false
}: {
  latency: number | null;
  compact?: boolean;
}) {
  const live = latency !== null;
  return (
    <span
      className={cn("conn", live ? "is-live" : "is-idle", compact && "conn--compact")}
      title={
        live
          ? `Round-trip ${latency} ms between open tabs â€” playback stays in step.`
          : "Open Music2Gether in a second tab to watch live sync in action."
      }
    >
      <span className="conn__dot" />
      <span className="conn__label">{live ? "Live sync" : "Ready to sync"}</span>
      {live && !compact && <span className="conn__meta">{latency} ms</span>}
    </span>
  );
}

export function Badge({
  children,
  tone = "soft",
  className
}: {
  children: ReactNode;
  tone?: "soft" | "live" | "violet" | "coral" | "cyan" | "lime" | "warn";
  className?: string;
}) {
  return <span className={cn("badge", `badge--${tone}`, className)}>{children}</span>;
}

export function Field({
  label,
  htmlFor,
  hint,
  error,
  children,
  className
}: {
  label: string;
  htmlFor?: string;
  hint?: ReactNode;
  error?: string | null;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("field", error && "has-error", className)}>
      <label className="field__label" htmlFor={htmlFor}>
        {label}
      </label>
      {children}
      {error ? (
        <p className="field__error" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="field__hint">{hint}</p>
      ) : null}
    </div>
  );
}

export function SectionHead({
  eyebrow,
  title,
  subtitle,
  action
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="section-head">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h2 className="section-head__title">{title}</h2>
        {subtitle && <p className="section-head__sub">{subtitle}</p>}
      </div>
      {action && <div className="section-head__action">{action}</div>}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  size = "md",
  className,
  icon
}: {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  size?: "sm" | "md" | "lg";
  className?: string;
  icon?: ReactNode;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onCloseRef.current();
      }
    };
    document.addEventListener("keydown", onKey, true);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const timer = window.setTimeout(() => panelRef.current?.focus(), 20);
    return () => {
      document.removeEventListener("keydown", onKey, true);
      document.body.style.overflow = previous;
      window.clearTimeout(timer);
    };
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className={cn("modal", `modal--${size}`, className)}
        role="dialog"
        aria-modal="true"
        aria-label={typeof title === "string" ? title : "Dialog"}
        ref={panelRef}
        tabIndex={-1}
      >
        <span className="modal__glow" aria-hidden="true" />
        {(title || subtitle) && (
          <header className="modal__head">
            <div className="modal__titles">
              {icon && <span className="modal__icon">{icon}</span>}
              <div>
                {title && <h2 className="modal__title">{title}</h2>}
                {subtitle && <p className="modal__sub">{subtitle}</p>}
              </div>
            </div>
            <button type="button" className="icon-btn" onClick={onClose} aria-label="Close dialog">
              <Icon name="close" size={18} />
            </button>
          </header>
        )}
        <div className="modal__body">{children}</div>
        {footer && <footer className="modal__foot">{footer}</footer>}
      </div>
    </div>,
    document.body
  );
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  body,
  confirmLabel = "Confirm",
  tone = "danger",
  icon = "trash"
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  body: string;
  confirmLabel?: string;
  tone?: "danger" | "primary";
  icon?: "trash" | "logout" | "flag";
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      icon={<Icon name={icon} size={18} />}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className={cn("btn", tone === "danger" ? "btn-danger" : "btn-primary")}
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            {confirmLabel}
          </button>
        </>
      }
    >
      <p className="modal__text">{body}</p>
    </Modal>
  );
}

export function ToastStack() {
  const { toasts, dismissToast } = useStore();
  if (!toasts.length) return null;
  return createPortal(
    <div className="toasts" aria-live="polite" aria-atomic="false">
      {toasts.map((toast) => (
        <div key={toast.id} className={cn("toast", `toast--${toast.tone}`)} role="status">
          <span className="toast__icon">
            <Icon
              name={toast.tone === "success" ? "check" : toast.tone === "error" ? "flag" : "sparkles"}
              size={17}
            />
          </span>
          <div className="toast__copy">
            <strong>{toast.title}</strong>
            {toast.message && <span>{toast.message}</span>}
          </div>
          <button
            type="button"
            className="toast__close"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss notification"
          >
            <Icon name="close" size={14} />
          </button>
        </div>
      ))}
    </div>,
    document.body
  );
}

export function EmptyState({
  icon = "music",
  title,
  body,
  action
}: {
  icon?: Parameters<typeof Icon>[0]["name"];
  title: string;
  body?: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty">
      <span className="empty__icon">
        <Icon name={icon} size={26} />
      </span>
      <h3>{title}</h3>
      {body && <p>{body}</p>}
      {action && <div className="empty__action">{action}</div>}
    </div>
  );
}

export function Skeleton({
  className,
  style
}: {
  className?: string;
  style?: CSSProperties;
}) {
  return <span className={cn("skeleton", className)} style={style} aria-hidden="true" />;
}

export function RoomCardSkeleton() {
  return (
    <div className="room-card room-card--skeleton glass">
      <Skeleton style={{ height: 92, borderRadius: 18 }} />
      <div style={{ display: "grid", gap: 10, marginTop: 14 }}>
        <Skeleton style={{ height: 16, width: "60%", borderRadius: 8 }} />
        <Skeleton style={{ height: 12, width: "85%", borderRadius: 8 }} />
        <Skeleton style={{ height: 12, width: "40%", borderRadius: 8 }} />
      </div>
    </div>
  );
}

export function Duration({ src }: { src: string }) {
  const seconds = useTrackDuration(src);
  return <span className="duration">{seconds ? formatTime(seconds) : "â€”:â€”"}</span>;
}

export function TrackRow({
  track,
  index,
  playing = false,
  liked = false,
  onLike,
  onPlay,
  actions,
  subtitle,
  className,
  compact = false
}: {
  track: Track;
  index?: number;
  playing?: boolean;
  liked?: boolean;
  onLike?: () => void;
  onPlay?: () => void;
  actions?: ReactNode;
  subtitle?: ReactNode;
  className?: string;
  compact?: boolean;
}) {
  const interactive = Boolean(onPlay);
  return (
    <div className={cn("track-row", playing && "is-playing", compact && "track-row--compact", className)}>
      <div
        className="track-row__main"
        role={interactive ? "button" : undefined}
        tabIndex={interactive ? 0 : undefined}
        onClick={onPlay}
        onKeyDown={(event) => {
          if (!interactive) return;
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            onPlay?.();
          }
        }}
        aria-label={interactive ? `Play ${track.title} by ${track.artist}` : undefined}
      >
        {index !== undefined ? (
          <span className="track-row__index" aria-hidden="true">
            {playing ? <Equalizer bars={3} /> : String(index).padStart(2, "0")}
          </span>
        ) : null}
        <TrackArt track={track} size={compact ? 38 : 46} playing={playing} className="track-row__art" rounded={12} />
        <span className="track-row__info">
          <span className="track-row__title">{track.title}</span>
          <span className="track-row__sub">{subtitle ?? `${track.artist} Â· ${track.genres[0]}`}</span>
        </span>
      </div>
      <span className="track-row__meta">
        <span className="track-row__mood">{track.mood}</span>
        <Duration src={track.src} />
      </span>
      <div className="track-row__actions">
        {actions}
        {onLike && (
          <button
            type="button"
            className={cn("icon-btn icon-btn--heart", liked && "is-liked")}
            onClick={onLike}
            aria-pressed={liked}
            aria-label={liked ? `Remove ${track.title} from liked songs` : `Like ${track.title}`}
            title={liked ? "Remove from Liked Songs" : "Add to Liked Songs"}
          >
            <Icon name="heart" size={17} />
          </button>
        )}
      </div>
    </div>
  );
}

export function ShareButton({
  room,
  className,
  compact = false
}: {
  room: Room;
  className?: string;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const { pushToast } = useStore();
  const url = `${window.location.origin}/room/${room.id}`;
  const message = `Join my music room! Room code: ${room.id}`;

  const copyLink = async () => {
    const ok = await copyText(`${message} ${url}`);
    if (ok) {
      setCopied(true);
      pushToast("Link copied", room.id, "success");
      window.setTimeout(() => setCopied(false), 2200);
    } else {
      pushToast("Copy this link", url, "info");
    }
  };

  const socials = [
    {
      name: "WhatsApp",
      icon: "whatsapp" as const,
      href: `https://wa.me/?text=${encodeURIComponent(`${message} ${url}`)}`
    },
    {
      name: "Twitter",
      icon: "twitter" as const,
      href: `https://twitter.com/intent/tweet?text=${encodeURIComponent(message)}&url=${encodeURIComponent(url)}`
    },
    {
      name: "Facebook",
      icon: "facebook" as const,
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`
    },
    {
      name: "Telegram",
      icon: "telegram" as const,
      href: `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(message)}`
    }
  ];

  return (
    <>
      <button
        type="button"
        className={cn("btn btn-glass", compact && "btn-sm", className)}
        onClick={() => setOpen(true)}
      >
        <Icon name="share" size={16} /> Share
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="Share Room" size="sm">
        <div className="share-room">
          <p className="share-room__label">Room Code</p>
          <p className="share-room__code">
            <code>{room.id}</code>
          </p>
          <div className="share-link">
            <Icon name="link" size={16} />
            <code>{url}</code>
            <button type="button" className="btn btn-primary btn-sm" onClick={copyLink}>
              <Icon name="copy" size={15} />
              {copied ? "Copied!" : "Copy Link"}
            </button>
          </div>
          <p className="share-room__label">Or share via</p>
          <div className="share-socials">
            {socials.map((social) => (
              <a
                key={social.name}
                className="share-social"
                href={social.href}
                target="_blank"
                rel="noreferrer noopener"
              >
                <Icon name={social.icon} size={17} />
                {social.name}
              </a>
            ))}
          </div>
        </div>
      </Modal>
    </>
  );
}

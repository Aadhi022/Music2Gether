import { TRACK_MAP } from "./data";
import type { Track } from "./types";

const STORAGE_KEY = "m2g.youtube.tracks.v1";
const CHANNEL_NAME = "m2g.youtube.tracks";
const VIDEO_ID_RE = /^[\w-]{11}$/;

export const YOUTUBE_API_KEY = (import.meta.env.VITE_YOUTUBE_API_KEY ?? "").trim();
export const hasYouTubeKey = YOUTUBE_API_KEY.length > 0;

type SearchItem = {
  id: { videoId?: string };
  snippet: { title: string; channelTitle: string };
};

function decodeEntities(value: string): string {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'");
}

function readStored(): Record<string, Track> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, Track>) : {};
  } catch {
    return {};
  }
}

function writeStored(tracks: Record<string, Track>) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tracks));
  } catch {
    /* storage is optional */
  }
}

const channel =
  typeof BroadcastChannel !== "undefined" ? new BroadcastChannel(CHANNEL_NAME) : null;

function hydrate() {
  const stored = readStored();
  Object.entries(stored).forEach(([id, track]) => {
    if (!TRACK_MAP[id]) TRACK_MAP[id] = { ...track, youtubeId: track.youtubeId ?? id.slice(3) };
  });
}

hydrate();

if (channel) {
  channel.onmessage = (event: MessageEvent) => {
    const data = event.data as { type?: string; track?: Track } | undefined;
    if (data?.type === "track" && data.track?.id) rememberTrack(data.track, false);
  };
}

export function rememberTrack(track: Track, broadcast = true) {
  if (!track.youtubeId) return;
  TRACK_MAP[track.id] = track;
  const stored = readStored();
  stored[track.id] = track;
  writeStored(stored);
  if (broadcast) channel?.postMessage({ type: "track", track });
}

export function youtubeIdFromInput(value: string): string | null {
  const input = value.trim();
  if (VIDEO_ID_RE.test(input)) return input;

  const patterns = [
    /(?:youtube\.com\/watch\?(?:.*&)?v=|youtube\.com\/embed\/|youtube\.com\/shorts\/|youtu\.be\/)([\w-]{11})/i,
    /(?:^|\?|\&)v=([\w-]{11})/i
  ];
  for (const pattern of patterns) {
    const match = input.match(pattern);
    if (match?.[1] && VIDEO_ID_RE.test(match[1])) return match[1];
  }
  return null;
}

export function trackFromVideoId(
  videoId: string,
  info?: { title?: string; artist?: string }
): Track {
  const palette = [
    ["#7c5cff", "#22d3ee"],
    ["#ff5c8a", "#ffb45c"],
    ["#22d3ee", "#a3e635"],
    ["#f472b6", "#7c5cff"],
    ["#fbbf24", "#ff5c8a"]
  ];
  const pair = palette[videoId.charCodeAt(0) % palette.length];
  return {
    id: `yt_${videoId}`,
    title: info?.title ? decodeEntities(info.title) : `Video ${videoId}`,
    artist: info?.artist ? decodeEntities(info.artist) : "YouTube",
    genres: ["YouTube"],
    mood: "Video",
    src: `https://www.youtube.com/watch?v=${videoId}`,
    youtubeId: videoId,
    cover: { from: pair[0], to: pair[1], glyph: "▶" }
  };
}

export async function videoInfo(videoId: string): Promise<{ title?: string; artist?: string }> {
  try {
    const url = `https://www.youtube.com/oembed?url=${encodeURIComponent(
      `https://www.youtube.com/watch?v=${videoId}`
    )}&format=json`;
    const response = await fetch(url);
    if (!response.ok) return {};
    const data = (await response.json()) as { title?: string; author_name?: string };
    return { title: data.title, artist: data.author_name };
  } catch {
    return {};
  }
}

export async function searchYouTube(query: string): Promise<Track[]> {
  if (!YOUTUBE_API_KEY) return [];
  const url = new URL("https://www.googleapis.com/youtube/v3/search");
  url.searchParams.set("part", "snippet");
  url.searchParams.set("type", "video");
  url.searchParams.set("maxResults", "12");
  url.searchParams.set("q", query);
  url.searchParams.set("key", YOUTUBE_API_KEY);

  const response = await fetch(url.toString());
  if (!response.ok) {
    let detail = "";
    try {
      const body = (await response.json()) as { error?: { message?: string } };
      detail = body.error?.message ?? "";
    } catch {
      /* ignore */
    }
    throw new Error(detail || `YouTube search failed (${response.status})`);
  }
  const data = (await response.json()) as { items?: SearchItem[] };
  return (data.items ?? [])
    .filter((item) => item.id.videoId)
    .map((item) =>
      trackFromVideoId(item.id.videoId!, {
        title: item.snippet.title,
        artist: item.snippet.channelTitle
      })
    );
}

type YTNamespace = {
  Player: new (
    target: HTMLElement | string,
    options: Record<string, unknown>
  ) => {
    playVideo: () => void;
    pauseVideo: () => void;
    seekTo: (seconds: number, allowSeekAhead: boolean) => void;
    getCurrentTime: () => number;
    getDuration: () => number;
    destroy: () => void;
  };
};

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let apiPromise: Promise<YTNamespace> | null = null;

export function loadYouTubeApi(): Promise<YTNamespace> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (apiPromise) return apiPromise;

  apiPromise = new Promise<YTNamespace>((resolve) => {
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previous?.();
      if (window.YT) resolve(window.YT);
    };
    if (!document.querySelector("script[data-youtube-player-api]")) {
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.dataset.youtubePlayerApi = "true";
      script.async = true;
      document.head.appendChild(script);
    }
  });
  return apiPromise;
}

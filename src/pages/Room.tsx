import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent
} from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Icon } from "../components/Icons";
import {
  Aurora,
  Avatar,
  Equalizer,
  Field,
  Logo,
  Modal,
  ShareButton,
  TrackArt
} from "../components/ui";
import { TRACKS, TRACK_MAP } from "../lib/data";
import { useStore } from "../lib/store";
import type { Playlist, Track } from "../lib/types";
import {
  hasYouTubeKey,
  loadYouTubeApi,
  rememberTrack,
  searchYouTube,
  trackFromVideoId,
  videoInfo,
  youtubeIdFromInput
} from "../lib/youtube";
import {
  cn,
  copyText,
  formatTime,
  timeAgo,
  useTrackDuration
} from "../lib/utils";

type TabKey = "search" | "chat" | "queue";

function SongOptions({
  roomId,
  track,
  onAddToPlaylist
}: {
  roomId: string;
  track: Track;
  onAddToPlaylist: (track: Track) => void;
}) {
  const { addToQueue, playTrack, toggleLike, isLiked, pushToast } = useStore();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  return (
    <div className="song-menu" ref={ref}>
      <button
        type="button"
        className="icon-btn"
        aria-label="Song options"
        title="Song options"
        aria-expanded={open}
        onClick={(event) => {
          event.stopPropagation();
          setOpen((value) => !value);
        }}
      >
        <Icon name="more" size={17} />
      </button>
      {open && (
        <div className="song-menu-dropdown" role="menu">
          <button
            type="button"
            className="song-menu-item"
            role="menuitem"
            onClick={(event) => {
              event.stopPropagation();
              playTrack(roomId, track.id);
              pushToast("Now playing", track.title, "success");
              setOpen(false);
            }}
          >
            <Icon name="play" size={15} /> Play Now
          </button>
          <button
            type="button"
            className="song-menu-item"
            role="menuitem"
            onClick={(event) => {
              event.stopPropagation();
              addToQueue(roomId, track.id, "next");
              pushToast("Play Next", `${track.title} will play next.`, "success");
              setOpen(false);
            }}
          >
            <Icon name="plus" size={15} /> Play Next
          </button>
          <button
            type="button"
            className="song-menu-item"
            role="menuitem"
            onClick={(event) => {
              event.stopPropagation();
              addToQueue(roomId, track.id, "last");
              pushToast("Play Last", `${track.title} added to the queue.`, "success");
              setOpen(false);
            }}
          >
            <Icon name="queue" size={15} /> Play Last
          </button>
          <button
            type="button"
            className="song-menu-item"
            role="menuitem"
            onClick={(event) => {
              event.stopPropagation();
              onAddToPlaylist(track);
              setOpen(false);
            }}
          >
            <Icon name="library" size={15} /> Add to Playlist
          </button>
          <button
            type="button"
            className="song-menu-item"
            role="menuitem"
            onClick={(event) => {
              event.stopPropagation();
              if (isLiked(track.id)) {
                pushToast("Already liked", track.title, "info");
              } else {
                toggleLike(track.id);
                pushToast("Added to Liked Songs", track.title, "success");
              }
              setOpen(false);
            }}
          >
            <Icon name="heart" size={15} /> Add to Liked Songs
          </button>
        </div>
      )}
    </div>
  );
}

function SongResult({
  roomId,
  track,
  onAddToPlaylist
}: {
  roomId: string;
  track: Track;
  onAddToPlaylist: (track: Track) => void;
}) {
  useEffect(() => {
    if (track.youtubeId) rememberTrack(track);
  }, [track]);

  return (
    <div className="track-row">
      <div className="track-row__main">
        <TrackArt track={track} size={46} className="track-row__art" rounded={12} />
        <span className="track-row__info">
          <span className="track-row__title">{track.title}</span>
          <span className="track-row__sub">
            {track.artist} · {track.genres[0]}
          </span>
        </span>
      </div>
      <div className="track-row__actions">
        <SongOptions roomId={roomId} track={track} onAddToPlaylist={onAddToPlaylist} />
      </div>
    </div>
  );
}

export default function RoomPage() {
  const { roomId = "" } = useParams();
  const navigate = useNavigate();
  const {
    rooms,
    account,
    library,
    joinRoom,
    leaveRoom,
    removeMember,
    deleteRoom,
    updateRoom,
    nextTrack,
    prevTrack,
    togglePlay,
    addToQueue,
    removeFromQueue,
    sendMessage,
    toggleLike,
    isLiked,
    createPlaylist,
    addToPlaylist,
    pushToast,
    refreshRooms
  } = useStore();

  const room = rooms[roomId];
  const member = room?.members.find((entry) => entry.id === account?.id);
  const isHost = Boolean(room && account && room.hostId === account.id);
  const canControl = Boolean(room && (!room.adminOnly || isHost));
  const track = room?.trackId ? TRACK_MAP[room.trackId] : null;
  const youtubeId = track?.youtubeId ?? "";
  const isYouTube = Boolean(youtubeId);

  const [tab, setTab] = useState<TabKey>("search");
  const [search, setSearch] = useState("");
  const [chatText, setChatText] = useState("");
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [drawer, setDrawer] = useState<"liked" | "playlists" | null>(null);
  const [playlistFor, setPlaylistFor] = useState<Track | null>(null);
  const [activePlaylist, setActivePlaylist] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [playlistName, setPlaylistName] = useState("");
  const [playlistDesc, setPlaylistDesc] = useState("");
  const [audioBlocked, setAudioBlocked] = useState(false);
  const [audioError, setAudioError] = useState(false);
  const [youtubeBlocked, setYoutubeBlocked] = useState(false);
  const [youtubeError, setYoutubeError] = useState("");
  const [youtubeResults, setYoutubeResults] = useState<Track[]>([]);
  const [youtubeLoading, setYoutubeLoading] = useState(false);
  const [manualLink, setManualLink] = useState("");
  const [floatingChatOpen, setFloatingChatOpen] = useState(false);
  const [floatingText, setFloatingText] = useState("");
  const [time, setTime] = useState(0);
  const [scrub, setScrub] = useState<number | null>(null);
  const [runtime, setRuntime] = useState(0);
  const [unread, setUnread] = useState(0);

  const audioRef = useRef<HTMLAudioElement>(null);
  const youtubeContainerRef = useRef<HTMLDivElement>(null);
  const youtubePlayerRef = useRef<{
    playVideo: () => void;
    pauseVideo: () => void;
    seekTo: (seconds: number, allowSeekAhead: boolean) => void;
    getCurrentTime: () => number;
    getDuration: () => number;
    destroy: () => void;
  } | null>(null);
  const roomRef = useRef(room);
  roomRef.current = room;
  const endHandlerRef = useRef<() => void>(() => undefined);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const floatChatEndRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const previousMessages = useRef(room?.messages.length ?? 0);
  const knownDuration = useTrackDuration(isYouTube ? "" : track?.src ?? "");
  const targetRef = useRef({ position: 0, at: Date.now(), playing: false });

  // Always confirm membership from Supabase when entering a room, so a stale
  // local state cannot skip the Join dialog or grant host controls.
  useEffect(() => {
    void refreshRooms();
  }, [roomId, account?.id, refreshRooms]);

  useEffect(() => {
    if (!room) return;
    targetRef.current = {
      position: room.position,
      at: room.playingUpdatedAt,
      playing: room.isPlaying
    };
  }, [room?.position, room?.playingUpdatedAt, room?.isPlaying, room]);

  const livePosition = (length?: number) => {
    const value = targetRef.current;
    if (!value.playing) return value.position;
    const raw = value.position + (Date.now() - value.at) / 1000;
    const total =
      length ||
      knownDuration ||
      audioRef.current?.duration ||
      youtubePlayerRef.current?.getDuration?.() ||
      0;
    return total > 0 ? raw % total : raw;
  };

  const trackSrc = track?.src ?? "";

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !track || isYouTube) return;
    setAudioError(false);
    setAudioBlocked(false);
    audio.src = track.src;
    audio.load();
    const target = livePosition(audio.duration);
    const align = () => {
      try {
        audio.currentTime = Math.min(livePosition(audio.duration), audio.duration || target);
      } catch {
        /* metadata not ready */
      }
      if (targetRef.current.playing && member) {
        audio.play().catch(() => setAudioBlocked(true));
      }
    };
    if (audio.readyState >= 1) align();
    else audio.addEventListener("loadedmetadata", align, { once: true });
    return () => {
      audio.removeEventListener("loadedmetadata", align);
      audio.pause();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trackSrc, Boolean(member)]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !track || !member || isYouTube) return;
    const target = livePosition(audio.duration);
    if (Number.isFinite(audio.duration) && Math.abs(audio.currentTime - target) > 0.9) {
      try {
        audio.currentTime = Math.min(target, audio.duration || target);
      } catch {
        /* ignore */
      }
    }
    if (room?.isPlaying) audio.play().catch(() => setAudioBlocked(true));
    else audio.pause();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room?.isPlaying, room?.playingUpdatedAt, room?.position, trackSrc, Boolean(member)]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !member) return;
    audio.volume = 0.85;
  }, [audioBlocked, member]);

  // Create one YouTube iframe player per video and keep it in step with the room.
  // The IFrame API replaces its target node with an iframe, so we give it a
  // node React does not manage. Otherwise React tries to remove the old div
  // and the whole page can crash to a white screen.
  useEffect(() => {
    if (!isYouTube) return;
    let cancelled = false;
    let host: HTMLDivElement | null = null;
    setYoutubeError("");
    setYoutubeBlocked(false);
    loadYouTubeApi()
      .then((YT) => {
        if (cancelled || !youtubeContainerRef.current) return;
        host = youtubeContainerRef.current;
        try {
          youtubePlayerRef.current?.destroy();
        } catch {
          /* ignore */
        }
        const target = document.createElement("div");
        host.appendChild(target);
        youtubePlayerRef.current = new YT.Player(target, {
          videoId: youtubeId,
          playerVars: {
            playsinline: 1,
            controls: 0,
            disablekb: 1,
            modestbranding: 1,
            rel: 0
          },
          events: {
            onReady: (event: { target: { getDuration: () => number; seekTo: (s: number, a: boolean) => void; playVideo: () => void; pauseVideo: () => void } }) => {
              const player = event.target;
              try {
                const dur = player.getDuration?.() || 0;
                player.seekTo(Math.min(livePosition(dur), dur || 0), true);
                if (
                  targetRef.current.playing &&
                  roomRef.current?.members.some((entry) => entry.id === account?.id)
                ) {
                  player.playVideo();
                } else {
                  player.pauseVideo();
                }
              } catch {
                /* player not ready */
              }
            },
            onStateChange: (event: { data: number }) => {
              if (event.data === 1) setYoutubeBlocked(false);
              if (event.data === 2 && roomRef.current?.isPlaying) setYoutubeBlocked(true);
            },
            onError: () => setYoutubeError("This video could not be played.")
          }
        });
      })
      .catch(() => setYoutubeError("Could not load the YouTube player."));
    return () => {
      cancelled = true;
      try {
        youtubePlayerRef.current?.destroy();
      } catch {
        /* ignore */
      }
      youtubePlayerRef.current = null;
      if (host?.isConnected) host.replaceChildren();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [youtubeId, isYouTube]);

  useEffect(() => {
    const player = youtubePlayerRef.current;
    if (!isYouTube || !player || !member) return;
    try {
      const dur = player.getDuration?.() || 0;
      const target = Math.min(livePosition(dur), dur || 0);
      if (dur && Math.abs(player.getCurrentTime() - target) > 1) player.seekTo(target, true);
      if (room?.isPlaying) player.playVideo();
      else player.pauseVideo();
    } catch {
      /* ignore */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isYouTube, youtubeId, room?.isPlaying, room?.playingUpdatedAt, room?.position, Boolean(member)]);

  useEffect(() => {
    const id = window.setInterval(() => {
      if (isYouTube) {
        const player = youtubePlayerRef.current;
        if (!player) return;
        const dur = player.getDuration?.() || 0;
        setRuntime(dur);
        setTime(player.getCurrentTime?.() || 0);
        if (dur && roomRef.current?.isPlaying && player.getCurrentTime() >= dur - 0.7) {
          endHandlerRef.current();
        }
        return;
      }
      const audio = audioRef.current;
      if (audio && audio.readyState >= 1) {
        setRuntime(audio.duration || 0);
        if (!audioBlocked) setTime(audio.currentTime);
        else setTime(livePosition(audio.duration));
      } else {
        setTime(livePosition());
      }
    }, 500);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trackSrc, audioBlocked, isYouTube]);

  useEffect(() => {
    if (!room) return;
    if (room.messages.length > previousMessages.current) {
      if (tab !== "chat") {
        setUnread((count) => count + (room.messages.length - previousMessages.current));
      }
    }
    previousMessages.current = room.messages.length;
  }, [room?.messages.length, tab, room]);

  useEffect(() => {
    if (tab === "chat") {
      setUnread(0);
      chatEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  }, [tab, room?.messages.length]);

  useEffect(() => {
    if (floatingChatOpen) {
      floatChatEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  }, [floatingChatOpen, room?.messages.length]);

  // Real YouTube search runs when an API key is configured.
  useEffect(() => {
    const query = search.trim();
    if (query.length < 4 || !hasYouTubeKey) {
      setYoutubeResults([]);
      setYoutubeError("");
      setYoutubeLoading(false);
      return;
    }
    let active = true;
    setYoutubeLoading(true);
    setYoutubeError("");
    const timer = window.setTimeout(() => {
      searchYouTube(query)
        .then((tracks) => {
          if (!active) return;
          tracks.forEach((item) => rememberTrack(item));
          setYoutubeResults(tracks);
        })
        .catch((error: unknown) => {
          if (active) setYoutubeError(error instanceof Error ? error.message : "YouTube search failed.");
        })
        .finally(() => {
          if (active) setYoutubeLoading(false);
        });
    }, 350);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [search]);

  if (!room) {
    return (
      <div className="room-page room-page--missing">
        <Aurora variant="deep" />
        <div className="room-missing glass">
          <span className="room-missing__icon">
            <Icon name="radio" size={30} />
          </span>
          <h1>Room not found</h1>
          <p>This room may have ended. Ask the host for a fresh link.</p>
          <div className="room-missing__actions">
            <Link to="/home" className="btn btn-light">
              Back to home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const membersSorted = [...room.members].sort((a, b) => {
    if (a.isHost) return -1;
    if (b.isHost) return 1;
    return a.joinedAt - b.joinedAt;
  });
  const duration = knownDuration || runtime || 240;
  const progressValue = scrub ?? time;
  const playing = room.isPlaying && !(isYouTube ? youtubeBlocked : audioBlocked);

  const commitScrub = () => {
    if (scrub !== null) {
      if (isYouTube) youtubePlayerRef.current?.seekTo(scrub, true);
      else if (audioRef.current) audioRef.current.currentTime = scrub;
      updateRoom(room.id, { position: scrub, playingUpdatedAt: Date.now() });
      setScrub(null);
    }
  };

  const handlePlay = () => {
    if (!canControl) {
      pushToast("Admin control enabled!", "Only admins can control the playback.", "info");
      return;
    }
    if (isYouTube ? youtubeBlocked : audioBlocked) {
      if (isYouTube) {
        youtubePlayerRef.current?.playVideo();
        setYoutubeBlocked(false);
      } else {
        audioRef.current
          ?.play()
          .then(() => setAudioBlocked(false))
          .catch(() => undefined);
      }
      return;
    }
    togglePlay(room.id);
  };

  const handlePrev = () => {
    if (!canControl) return;
    prevTrack(room.id);
  };

  const handleNext = () => {
    if (!canControl) return;
    if (!room.queue.length) {
      pushToast("Queue is empty", "Search and add songs to get started!", "info");
      return;
    }
    nextTrack(room.id);
  };

  const handleEnded = () => {
    if (!canControl) return;
    if (!room.queue.length) {
      updateRoom(room.id, { isPlaying: false, position: 0, playingUpdatedAt: Date.now() });
      return;
    }
    nextTrack(room.id, true);
  };
  endHandlerRef.current = handleEnded;

  const submitManualLink = async (event: FormEvent) => {
    event.preventDefault();
    const id = youtubeIdFromInput(manualLink);
    if (!id) {
      pushToast("Invalid link", "Paste a YouTube link or 11-character video ID.", "error");
      return;
    }
    setYoutubeLoading(true);
    const info = await videoInfo(id);
    const item = trackFromVideoId(id, info);
    rememberTrack(item);
    addToQueue(room.id, item.id, "last");
    setManualLink("");
    setYoutubeLoading(false);
    setTab("queue");
    pushToast("Play Last", `${item.title} · ${item.artist}`, "success");
  };

  const send = (event: FormEvent) => {
    event.preventDefault();
    if (!chatText.trim()) return;
    sendMessage(room.id, chatText);
    setChatText("");
  };

  const sendFloating = (event: FormEvent) => {
    event.preventDefault();
    if (!floatingText.trim()) return;
    sendMessage(room.id, floatingText);
    setFloatingText("");
  };

  const copyCode = async () => {
    const ok = await copyText(room.id);
    pushToast(ok ? "Room code copied" : "Copy this code", room.id, ok ? "success" : "info");
  };

  const goToSearch = () => {
    setTab("search");
    window.setTimeout(() => {
      searchRef.current?.focus();
      document
        .querySelector(".room-panel")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  };

  const handleRemoveMember = async (memberId: string, name: string) => {
    const result = await removeMember(room.id, memberId);
    if (!result.ok) {
      pushToast("Could not remove member", result.error ?? "Try again.", "error");
      return;
    }
    pushToast("Member removed", name, "success");
  };

  const handleDeleteRoom = async () => {
    const result = await deleteRoom(room.id);
    if (!result.ok) {
      pushToast("Could not delete room", result.error ?? "Try again.", "error");
      return;
    }
    setDeleteOpen(false);
    navigate("/home");
  };

  const openAddToPlaylist = (item: Track) => {
    setPlaylistFor(item);
    setCreating(false);
    setActivePlaylist(null);
    setDrawer("playlists");
  };

  const submitPlaylist = (event: FormEvent) => {
    event.preventDefault();
    if (!playlistName.trim()) return;
    const playlist = createPlaylist(playlistName, playlistDesc);
    if (!playlist) return;
    if (playlistFor) addToPlaylist(playlist.id, playlistFor.id);
    setPlaylistName("");
    setPlaylistDesc("");
    setCreating(false);
    setActivePlaylist(null);
    pushToast("Playlist created", playlist.name, "success");
  };

  const results = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (query.length < 4) return [];
    return TRACKS.filter((item) =>
      `${item.title} ${item.artist} ${item.genres.join(" ")}`
        .toLowerCase()
        .includes(query)
    ).slice(0, 20);
  }, [search]);

  const likedTracks = library.liked
    .map((id) => TRACK_MAP[id])
    .filter(Boolean) as Track[];

  const playlists = library.playlists;
  const currentPlaylist: Playlist | undefined = playlists.find(
    (entry) => entry.id === activePlaylist
  );

  return (
    <div className="room-page">
      <Aurora variant="deep" />
      {!isYouTube && (
        <audio
          ref={audioRef}
          preload="metadata"
          onEnded={handleEnded}
          onPlaying={() => setAudioBlocked(false)}
          onError={() => setAudioError(true)}
          onLoadedMetadata={() => {
            const audio = audioRef.current;
            if (!audio) return;
            setAudioError(false);
            setRuntime(audio.duration || 0);
          }}
        />
      )}
      <header className="room-top container">
        <div className="room-top__left">
          <Link to="/home" className="icon-btn icon-btn--glass" aria-label="Back to home">
            <Icon name="arrowLeft" size={18} />
          </Link>
          <Logo to="/home" tone="light" size="sm" />
          <span className="room-top__divider" aria-hidden="true" />
          <div className="room-top__title">
            <span className="room-top__status">
              <span className={cn("pulse-dot", !room.isPlaying && "is-paused")} />
              {room.isPlaying ? "LIVE NOW" : "ON PAUSE"}
            </span>
            <h1>{room.name}</h1>
          </div>
        </div>
        <div className="room-top__right">
          <button type="button" className="room-code" onClick={copyCode} title="Copy room code">
            <Icon name="link" size={14} />
            <code>{room.id}</code>
            <Icon name="copy" size={13} />
          </button>
          <span className="room-top__status">
            {room.members.length} {room.members.length === 1 ? "member" : "members"} listening
          </span>
          <ShareButton room={room} compact />
          {isHost && (
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => setDeleteOpen(true)}
              title="Delete room"
            >
              <Icon name="trash" size={15} /> Delete Room
            </button>
          )}
          <button
            type="button"
            className="btn btn-glass-dark btn-sm"
            onClick={() => setLeaveOpen(true)}
          >
            <Icon name="logout" size={15} /> {isHost ? "Close Room" : "Leave"}
          </button>
        </div>
      </header>

      <main className="container room-layout room-layout--single">
        <div className="room-main">
          <section className="player">
            <div className="player__bar-top">
              <span className="player__eyebrow">
                <Icon name="disc" size={14} /> NOW PLAYING
              </span>
              <div className="player__top-actions">
                {track && (
                  <button
                    type="button"
                    className={cn(
                      "icon-btn icon-btn--heart icon-btn--glass",
                      isLiked(track.id) && "is-liked"
                    )}
                    onClick={() => {
                      if (isLiked(track.id)) {
                        pushToast("Already liked", track.title, "info");
                      } else {
                        toggleLike(track.id);
                        pushToast("Added to Liked Songs", track.title, "success");
                      }
                    }}
                    aria-label="Add to Liked Songs"
                    title="Add to Liked Songs"
                  >
                    <Icon name="heart" size={17} />
                  </button>
                )}
                <span className="player__sync">
                  <span className="conn__dot" />
                  sync ready
                </span>
              </div>
            </div>

            {track ? (
              <>
                <div className="player__body">
                  <div
                    className={cn(
                      "player__art-wrap",
                      isYouTube && "player__art-wrap--video"
                    )}
                  >
                    {isYouTube ? (
                      <>
                        <div
                          className="youtube-player"
                          ref={youtubeContainerRef}
                          aria-label="YouTube player"
                        />
                        {youtubeBlocked && (
                          <button
                            type="button"
                            className="player__blocked"
                            onClick={() => {
                              youtubePlayerRef.current?.playVideo();
                              setYoutubeBlocked(false);
                            }}
                          >
                            <span className="player__blocked-icon">
                              <Icon name="play" size={26} />
                            </span>
                            <span>Tap to join the song</span>
                          </button>
                        )}
                      </>
                    ) : (
                      <>
                        <span
                          className="player__art-glow"
                          style={{ background: track.cover.to }}
                          aria-hidden="true"
                        />
                        <TrackArt track={track} size="100%" playing={playing} rounded={26} />
                        <span className="player__art-vinyl" aria-hidden="true" />
                      </>
                    )}
                  </div>
                  <div className="player__info">
                    <span className="player__kicker">
                      {room.isPlaying ? "Playing in sync" : "Paused by the room"}
                    </span>
                    <h2>{track.title}</h2>
                    <p>
                      {track.artist} <span>·</span> {track.genres.join(" / ")}
                    </p>
                    <div className="player__listeners">
                      <div className="avatar-stack avatar-stack--sm">
                        {membersSorted.slice(0, 5).map((entry) => (
                          <Avatar
                            key={entry.id}
                            name={entry.name}
                            emoji={entry.emoji}
                            color={entry.color}
                            size={26}
                            isHost={entry.isHost}
                          />
                        ))}
                      </div>
                      <span>
                        {room.members.length} listening · next up:{" "}
                        <strong>
                          {room.queue[0] ? TRACK_MAP[room.queue[0]]?.title : "queue is open"}
                        </strong>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="player__timeline">
                  <span className="player__time">{formatTime(progressValue)}</span>
                  <div className="range-wrap">
                    <input
                      type="range"
                      className="range range--seek"
                      min={0}
                      max={Math.max(1, Math.floor(duration))}
                      step={1}
                      value={Math.min(progressValue, duration)}
                      onChange={(event) => setScrub(Number(event.target.value))}
                      onPointerUp={commitScrub}
                      onTouchEnd={commitScrub}
                      onKeyUp={commitScrub}
                      onBlur={commitScrub}
                      disabled={!canControl}
                      aria-label="Seek through the song"
                      style={
                        {
                          "--progress": `${Math.min(100, (progressValue / duration) * 100)}%`
                        } as CSSProperties
                      }
                    />
                  </div>
                  <span className="player__time">{formatTime(duration)}</span>
                </div>

                <div className="player__controls">
                  <div className="player__controls-left" />
                  <div className="player__transport">
                    <button
                      type="button"
                      className="icon-btn icon-btn--glass player__skip"
                      onClick={handlePrev}
                      aria-label="Previous song"
                      title="Previous song"
                      disabled={!canControl}
                    >
                      <Icon name="skipBack" size={20} />
                    </button>
                    <button
                      type="button"
                      className="player__play"
                      onClick={handlePlay}
                      aria-label={playing ? "Pause" : "Play"}
                      title={playing ? "Pause" : "Play"}
                    >
                      <Icon name={playing ? "pause" : "play"} size={26} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn icon-btn--glass player__skip"
                      onClick={handleNext}
                      aria-label="Next song"
                      title="Next song"
                      disabled={!canControl}
                    >
                      <Icon name="skipForward" size={20} />
                    </button>
                  </div>
                  <div className="player__controls-right">
                    <button
                      type="button"
                      className="btn btn-glass-dark btn-sm player__queue-jump"
                      onClick={() => setTab("queue")}
                    >
                      <Icon name="queue" size={15} /> {room.queue.length} in queue
                    </button>
                  </div>
                </div>

                {audioError && (
                  <p className="player__error">
                    <Icon name="wifi" size={15} /> The audio stream did not load. Check your
                    connection and try again.
                  </p>
                )}
                {youtubeError && (
                  <p className="player__error">
                    <Icon name="wifi" size={15} /> {youtubeError}
                  </p>
                )}
                {room.adminOnly && !isHost && (
                  <div className="admin-control-blocked">
                    <strong>Admin control enabled!</strong>
                    <span>When admin control is enabled, only admins can control the playback.</span>
                  </div>
                )}
              </>
            ) : (
              <div className="player__empty">
                <div className="empty">
                  <span className="empty__icon">
                    <Icon name="music" size={26} />
                  </span>
                  <h3>No songs in queue. Search and add songs to get started!</h3>
                  <div className="empty__actions">
                    <button
                      type="button"
                      className="btn btn-light btn-sm"
                      onClick={goToSearch}
                    >
                      Find a song
                    </button>
                  </div>
                </div>
              </div>
            )}
          </section>

          <div className="room-drawers">
            <button
              type="button"
              className="btn btn-glass-dark drawer-button"
              onClick={() => {
                setActivePlaylist(null);
                setCreating(false);
                setDrawer("liked");
              }}
            >
              <Icon name="heart" size={16} /> Liked Songs
              <span className="drawer-count">{likedTracks.length}</span>
            </button>
            <button
              type="button"
              className="btn btn-glass-dark drawer-button"
              onClick={() => {
                setActivePlaylist(null);
                setCreating(false);
                setPlaylistFor(null);
                setDrawer("playlists");
              }}
            >
              <Icon name="library" size={16} /> Playlists
              <span className="drawer-count">{playlists.length}</span>
            </button>
          </div>

          <section className="room-members-section glass">
            <div className="room-members-section__head">
              <h3>
                <Icon name="users" size={16} /> Members
              </h3>
              <span>{room.members.length} listening</span>
            </div>
            <div className="room-members-list">
              {membersSorted.map((entry) => (
                <div className="room-member-item" key={entry.id}>
                  <Avatar
                    name={entry.name}
                    emoji={entry.emoji}
                    color={entry.color}
                    size={34}
                    isHost={entry.isHost}
                  />
                  <div className="room-member-item__info">
                    <strong>{entry.name}</strong>
                    <span>
                      @{entry.username}
                      {entry.isHost && " · Host"}
                      {entry.isSelf && " · You"}
                    </span>
                  </div>
                  {isHost && entry.id !== account?.id && (
                    <button
                      type="button"
                      className="icon-btn icon-btn--danger"
                      onClick={() => void handleRemoveMember(entry.id, entry.name)}
                      aria-label={`Remove ${entry.name}`}
                      title={`Remove ${entry.name}`}
                    >
                      <Icon name="close" size={16} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>

          <section className="room-panel">
            <div className="room-tabs" role="tablist" aria-label="Room panels">
              {(
                [
                  { key: "search" as const, label: "Search", icon: "search" as const },
                  {
                    key: "chat" as const,
                    label: "Chat",
                    icon: "message" as const,
                    badge: unread || undefined
                  },
                  {
                    key: "queue" as const,
                    label: "Up Next",
                    icon: "queue" as const,
                    badge: room.queue.length || undefined
                  }
                ] as const
              ).map((item) => (
                <button
                  key={item.key}
                  type="button"
                  role="tab"
                  aria-selected={tab === item.key}
                  className={cn("room-tab", tab === item.key && "is-active")}
                  onClick={() => setTab(item.key)}
                >
                  <Icon name={item.icon} size={16} />
                  {item.label}
                  {"badge" in item && item.badge ? (
                    <span className="room-tab__badge">{item.badge}</span>
                  ) : null}
                </button>
              ))}
            </div>

            <div className="room-tabpanels">
              {tab === "search" && (
                <div className="room-search">
                  <div className="search-inline">
                    <Icon name="search" size={18} />
                    <input
                      ref={searchRef}
                      type="search"
                      className="input"
                      placeholder="Search for songs..."
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      aria-label="Search for songs"
                    />
                    {search && (
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => setSearch("")}
                        aria-label="Clear song search"
                      >
                        <Icon name="close" size={15} />
                      </button>
                    )}
                  </div>
                  <p className="room-panel__label">
                    Enter song name and press enter
                    <span>
                      {search.trim().length < 4
                        ? "4+ characters"
                        : hasYouTubeKey
                          ? "YouTube + demo catalogue"
                          : "demo catalogue"}
                    </span>
                  </p>
                  {search.trim().length >= 4 && (
                    <div className="song-list">
                      {results.map((item) => (
                        <SongResult
                          key={item.id}
                          roomId={room.id}
                          track={item}
                          onAddToPlaylist={openAddToPlaylist}
                        />
                      ))}
                      {youtubeResults.length > 0 && (
                        <p className="youtube-group-label">
                          YouTube
                          <span>{youtubeResults.length} results</span>
                        </p>
                      )}
                      {youtubeResults.map((item) => (
                        <SongResult
                          key={item.id}
                          roomId={room.id}
                          track={item}
                          onAddToPlaylist={openAddToPlaylist}
                        />
                      ))}
                      {youtubeLoading && (
                        <p className="youtube-status">Searching YouTube...</p>
                      )}
                      {youtubeError && <p className="youtube-status">{youtubeError}</p>}
                      {!results.length &&
                        !youtubeResults.length &&
                        !youtubeLoading &&
                        !youtubeError && (
                          <div className="empty">
                            <span className="empty__icon">
                              <Icon name="search" size={26} />
                            </span>
                            <h3>No songs found</h3>
                            <p>Try another song name or artist.</p>
                          </div>
                        )}
                    </div>
                  )}
                  {(!hasYouTubeKey || youtubeError) && (
                    <form className="youtube-manual" onSubmit={submitManualLink}>
                      <p>
                        {hasYouTubeKey
                          ? "YouTube search failed. Paste a YouTube link or video ID to add a song."
                          : "YouTube search needs an API key. Paste a YouTube link or video ID to add a song."}
                      </p>
                      <div className="youtube-manual__row">
                        <input
                          type="text"
                          className="input"
                          placeholder="https://www.youtube.com/watch?v=..."
                          value={manualLink}
                          onChange={(event) => setManualLink(event.target.value)}
                          aria-label="YouTube link or video ID"
                        />
                        <button type="submit" className="btn btn-glass-dark btn-sm" disabled={youtubeLoading || !manualLink.trim()}>
                          Add video
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}

              {tab === "chat" && (
                <div className="room-chat">
                  <div className="chat-stream" aria-live="polite">
                    {room.messages.length ? (
                      room.messages.map((message) => {
                        const mine = message.authorId === account?.id;
                        return (
                          <div className={cn("chat-msg", mine && "is-mine")} key={message.id}>
                            <div className="chat-msg__bubble">
                              <span className="chat-msg__meta">
                                <strong>{message.authorName}</strong>
                                <span>{timeAgo(message.at)}</span>
                              </span>
                              <p>{message.text}</p>
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <div className="empty">
                        <span className="empty__icon">
                          <Icon name="message" size={26} />
                        </span>
                        <h3>Say hello</h3>
                        <p>Chat with everyone in the room.</p>
                      </div>
                    )}
                    <div ref={chatEndRef} />
                  </div>
                  <form className="chat-composer" onSubmit={send}>
                    <div className="chat-composer__row">
                      <input
                        type="text"
                        className="input"
                        placeholder="Type a message..."
                        value={chatText}
                        onChange={(event) => setChatText(event.target.value)}
                        aria-label="Type a message"
                      />
                      <button type="submit" className="btn btn-primary chat-send">
                        <Icon name="send" size={16} />
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {tab === "queue" && (
                <div className="room-queue">
                  {track && (
                    <div className="queue-now">
                      <span className="queue-now__label">
                        {room.isPlaying ? <Equalizer bars={4} /> : <Icon name="pause" size={12} />}
                        Now playing
                      </span>
                      <div className="queue-now__row">
                        <TrackArt track={track} size={54} playing={room.isPlaying} rounded={14} />
                        <div className="queue-now__info">
                          <strong>{track.title}</strong>
                          <span>{track.artist}</span>
                        </div>
                      </div>
                    </div>
                  )}
                  <div className="queue-head">
                    <p className="room-panel__label">
                      Up Next
                      <span>{room.queue.length} songs</span>
                    </p>
                    <button
                      type="button"
                      className="btn btn-glass-dark btn-sm"
                      onClick={goToSearch}
                    >
                      <Icon name="plus" size={14} /> Add songs
                    </button>
                  </div>
                  {room.queue.length ? (
                    <div className="song-list">
                      {room.queue.map((id, index) => {
                        const item = TRACK_MAP[id];
                        if (!item) return null;
                        return (
                          <div className="track-row" key={`${id}-${index}`}>
                            <div className="track-row__main">
                              <span className="track-row__index" aria-hidden="true">
                                {String(index + 1).padStart(2, "0")}
                              </span>
                              <TrackArt
                                track={item}
                                size={46}
                                className="track-row__art"
                                rounded={12}
                              />
                              <span className="track-row__info">
                                <span className="track-row__title">{item.title}</span>
                                <span className="track-row__sub">{item.artist}</span>
                              </span>
                            </div>
                            <div className="track-row__actions">
                              <SongOptions
                                roomId={room.id}
                                track={item}
                                onAddToPlaylist={openAddToPlaylist}
                              />
                              {canControl && (
                                <button
                                  type="button"
                                  className="icon-btn icon-btn--danger"
                                  onClick={() => removeFromQueue(room.id, index)}
                                  aria-label={`Remove ${item.title} from queue`}
                                >
                                  <Icon name="close" size={15} />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="empty">
                      <span className="empty__icon">
                        <Icon name="queue" size={26} />
                      </span>
                      <h3>No songs in queue. Search and add songs to get started!</h3>
                      <div className="empty__actions">
                        <button
                          type="button"
                          className="btn btn-light btn-sm"
                          onClick={goToSearch}
                        >
                          Search for songs
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>
        </div>
      </main>

      <footer className="room-footer container">
        <span>
          <span className="pulse-dot" /> Room {room.id} · {room.members.length} listening now
        </span>
      </footer>

      <Modal
        open={!member}
        onClose={() => navigate("/home")}
        title="Join Room?"
        size="sm"
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => navigate("/home")}>
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={async () => {
                const result = await joinRoom(room.id);
                if (!result.ok) {
                  pushToast("Could not join", result.error ?? "Try again.", "error");
                  return;
                }
                pushToast(`Welcome to ${room.name}`, "You're on the same second as everyone else.", "success");
              }}
            >
              Join Room
            </button>
          </>
        }
      >
        <p className="modal__text">Do you want to join this room and start listening together?</p>
      </Modal>

      <Modal
        open={leaveOpen}
        onClose={() => setLeaveOpen(false)}
        title={isHost ? "Close Room?" : "Leave Room?"}
        size="sm"
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setLeaveOpen(false)}>
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={async () => {
                await leaveRoom(room.id);
                setLeaveOpen(false);
                navigate("/home");
              }}
            >
              {isHost ? "Close Room" : "Leave Room"}
            </button>
          </>
        }
      >
        <p className="modal__text">
          {isHost
            ? "As the host, leaving will permanently close this room for everyone."
            : "Are you sure you want to leave this room? You'll need the room code to rejoin."}
        </p>
      </Modal>

      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Delete Room?"
        size="sm"
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setDeleteOpen(false)}>
              Cancel
            </button>
            <button type="button" className="btn btn-danger" onClick={() => void handleDeleteRoom()}>
              Delete Room
            </button>
          </>
        }
      >
        <p className="modal__text">
          This will permanently close the room for everyone. All members, chat and the queue will be removed.
        </p>
      </Modal>

      <Modal
        open={drawer === "liked"}
        onClose={() => setDrawer(null)}
        title="Liked Songs"
        subtitle={`${likedTracks.length} ${likedTracks.length === 1 ? "song" : "songs"}`}
        size="md"
      >
        {likedTracks.length ? (
          <div className="song-list">
            {likedTracks.map((item) => (
              <div className="track-row" key={item.id}>
                <div className="track-row__main">
                  <TrackArt track={item} size={46} className="track-row__art" rounded={12} />
                  <span className="track-row__info">
                    <span className="track-row__title">{item.title}</span>
                    <span className="track-row__sub">{item.artist}</span>
                  </span>
                </div>
                <div className="track-row__actions">
                  <button
                    type="button"
                    className="btn btn-queue btn-sm"
                    onClick={() => {
                      addToQueue(room.id, item.id, "last");
                      pushToast("Play Last", item.title, "success");
                    }}
                  >
                    Add to queue
                  </button>
                  <SongOptions
                    roomId={room.id}
                    track={item}
                    onAddToPlaylist={openAddToPlaylist}
                  />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty">
            <span className="empty__icon">
              <Icon name="heart" size={26} />
            </span>
            <h3>No liked songs yet</h3>
            <p>Tap the heart on a song to save it here.</p>
          </div>
        )}
      </Modal>

      <Modal
        open={drawer === "playlists"}
        onClose={() => {
          setDrawer(null);
          setPlaylistFor(null);
          setCreating(false);
        }}
        title={playlistFor ? "Add to Playlist" : "Your Playlists"}
        subtitle={
          playlistFor
            ? `Choose a playlist for ${playlistFor.title}`
            : `${playlists.length} ${playlists.length === 1 ? "playlist" : "playlists"}`
        }
        size="md"
      >
        {creating ? (
          <form className="playlist-create-form stack" onSubmit={submitPlaylist}>
            <Field label="Playlist Name *" htmlFor="playlist-name">
              <input
                id="playlist-name"
                type="text"
                className="input"
                maxLength={50}
                value={playlistName}
                onChange={(event) => setPlaylistName(event.target.value)}
                placeholder="My Awesome Playlist"
                autoFocus
              />
            </Field>
            <Field label="Description (Optional)" htmlFor="playlist-description">
              <textarea
                id="playlist-description"
                className="input textarea"
                maxLength={200}
                rows={3}
                value={playlistDesc}
                onChange={(event) => setPlaylistDesc(event.target.value)}
                placeholder="Add a description..."
              />
            </Field>
            <div className="playlist-create-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setCreating(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={!playlistName.trim()}>
                Create Playlist
              </button>
            </div>
          </form>
        ) : activePlaylist && currentPlaylist ? (
          <div className="playlist-detail">
            <button type="button" className="text-link" onClick={() => setActivePlaylist(null)}>
              <Icon name="arrowLeft" size={14} /> All playlists
            </button>
            <p className="room-panel__label">
              {currentPlaylist.name}
              <span>{currentPlaylist.trackIds.length} songs</span>
            </p>
            {currentPlaylist.trackIds.length ? (
              <div className="song-list">
                {currentPlaylist.trackIds.map((id) => {
                  const item = TRACK_MAP[id];
                  if (!item) return null;
                  return (
                    <div className="track-row" key={id}>
                      <div className="track-row__main">
                        <TrackArt track={item} size={46} className="track-row__art" rounded={12} />
                        <span className="track-row__info">
                          <span className="track-row__title">{item.title}</span>
                          <span className="track-row__sub">{item.artist}</span>
                        </span>
                      </div>
                      <div className="track-row__actions">
                        <button
                          type="button"
                          className="btn btn-queue btn-sm"
                          onClick={() => {
                            addToQueue(room.id, item.id, "last");
                            pushToast("Play Last", item.title, "success");
                          }}
                        >
                          Add to queue
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="empty">
                <span className="empty__icon">
                  <Icon name="music" size={26} />
                </span>
                <h3>No songs in this playlist</h3>
              </div>
            )}
          </div>
        ) : (
          <div className="stack">
            <button
              type="button"
              className="btn btn-glass"
              onClick={() => {
                setCreating(true);
                setPlaylistName("");
                setPlaylistDesc("");
              }}
            >
              <Icon name="plus" size={16} /> Create New Playlist
            </button>
            {playlists.length ? (
              <div className="playlist-list">
                {playlists.map((playlist) => (
                  <button
                    type="button"
                    className="playlist-list-item"
                    key={playlist.id}
                    onClick={() => {
                      if (playlistFor) {
                        const added = addToPlaylist(playlist.id, playlistFor.id);
                        if (added) pushToast("Song added to playlist", playlist.name, "success");
                        else pushToast("Already in playlist", playlist.name, "info");
                        setPlaylistFor(null);
                        setDrawer(null);
                        return;
                      }
                      setActivePlaylist(playlist.id);
                    }}
                  >
                    <span className="playlist-list-icon">
                      <Icon name="library" size={18} />
                    </span>
                    <span>
                      <strong>{playlist.name}</strong>
                      <small>
                        {playlist.trackIds.length}{" "}
                        {playlist.trackIds.length === 1 ? "song" : "songs"}
                      </small>
                    </span>
                    <Icon name="chevronRight" size={16} />
                  </button>
                ))}
              </div>
            ) : (
              <div className="empty">
                <span className="empty__icon">
                  <Icon name="library" size={26} />
                </span>
                <h3>No playlists yet</h3>
                <p>Create a playlist to keep your favourite songs together.</p>
              </div>
            )}
          </div>
        )}
      </Modal>

      {member && (
        <>
          {!floatingChatOpen && (
            <button
              type="button"
              className="floating-chat-button"
              onClick={() => {
                setUnread(0);
                setFloatingChatOpen(true);
              }}
              aria-label="Open chat"
              title="Open chat"
            >
              <Icon name="message" size={20} />
              {unread > 0 && <span className="floating-chat-badge">{unread}</span>}
            </button>
          )}
          {floatingChatOpen && (
            <aside className="floating-chat-panel glass" aria-label="Room chat">
              <div className="floating-chat-head">
                <strong>Room chat</strong>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => setFloatingChatOpen(false)}
                  aria-label="Close chat"
                >
                  <Icon name="close" size={17} />
                </button>
              </div>
              <div className="floating-chat-stream" aria-live="polite">
                {room.messages.length ? (
                  room.messages.map((message) => (
                    <div
                      className={cn(
                        "chat-msg",
                        message.authorId === account?.id && "is-mine"
                      )}
                      key={message.id}
                    >
                      <div className="chat-msg__bubble">
                        <span className="chat-msg__meta">
                          <strong>{message.authorName}</strong>
                          <span>{timeAgo(message.at)}</span>
                        </span>
                        <p>{message.text}</p>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="floating-chat-empty">No messages yet. Say hello!</p>
                )}
                <div ref={floatChatEndRef} />
              </div>
              <form className="floating-chat-form" onSubmit={sendFloating}>
                <input
                  type="text"
                  className="input"
                  placeholder="Type a message..."
                  value={floatingText}
                  onChange={(event) => setFloatingText(event.target.value)}
                  aria-label="Chat message"
                />
                <button type="submit" className="btn btn-primary btn-sm" aria-label="Send message">
                  <Icon name="send" size={15} />
                </button>
              </form>
            </aside>
          )}
        </>
      )}
    </div>
  );
}

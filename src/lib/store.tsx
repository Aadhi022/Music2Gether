import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode
} from "react";
import { TRACK_MAP } from "./data";
import type {
  ChatMessage,
  Library,
  Member,
  Playlist,
  Room,
  RoomPatch,
  Toast,
  ToastTone,
  Track,
  User
} from "./types";
import {
  colorFromName,
  readJSON,
  uid,
  writeJSON
} from "./utils";
import { supabase } from "./supabase";
import { rememberTrack, trackFromVideoId } from "./youtube";

const K = {
  rooms: "m2g.rooms.v2",
  account: "m2g.account.v1",
  accounts: "m2g.accounts.v1",
  tab: "m2g.tab.v1",
  lib: (id: string) => `m2g.library.v1.${id}`
};

const EMPTY_LIBRARY: Library = { liked: [], playlists: [] };

type CreateRoomInput = {
  name: string;
  description: string;
  genres: string[];
  capacity: number;
};

type JoinResult = { ok: boolean; error?: string };

type StoreValue = {
  account: User | null;
  authLoading: boolean;
  tabId: string;
  library: Library;
  toggleLike: (trackId: string) => boolean;
  isLiked: (trackId: string) => boolean;
  createPlaylist: (name: string, description: string) => Playlist | null;
  addToPlaylist: (id: string, trackId: string) => boolean;
  rooms: Record<string, Room>;
  roomList: Room[];
  createRoom: (input: CreateRoomInput) => { room?: Room; error?: string };
  joinRoom: (roomId: string) => Promise<JoinResult>;
  leaveRoom: (roomId: string) => Promise<void>;
  removeMember: (roomId: string, memberId: string) => Promise<JoinResult>;
  deleteRoom: (roomId: string) => Promise<JoinResult>;
  updateRoom: (roomId: string, patch: RoomPatch) => void;
  sendMessage: (roomId: string, text: string) => void;
  addToQueue: (roomId: string, trackId: string, mode: "next" | "last") => void;
  removeFromQueue: (roomId: string, index: number) => void;
  playTrack: (
    roomId: string,
    trackId: string,
    options?: { queue?: string[] }
  ) => void;
  nextTrack: (roomId: string, auto?: boolean) => void;
  prevTrack: (roomId: string) => void;
  togglePlay: (roomId: string) => void;
  seek: (roomId: string, seconds: number) => void;
  isMemberOf: (roomId: string) => boolean;
  refreshRooms: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<JoinResult>;
  signUp: (input: {
    name: string;
    username: string;
    email: string;
    password: string;
  }) => Promise<JoinResult>;
  googleSignIn: (redirectTo?: string) => Promise<JoinResult>;
  signOut: () => void;
  toasts: Toast[];
  pushToast: (title: string, message?: string, tone?: ToastTone) => void;
  dismissToast: (id: string) => void;
};

const StoreContext = createContext<StoreValue | null>(null);

function defaultLibraryFor(userId: string): Library {
  if (userId !== "u_ava") return { ...EMPTY_LIBRARY };
  return {
    liked: ["t1", "t3", "t9"],
    playlists: [
      {
        id: uid("pl"),
        name: "Sunset Drive",
        description: "Windows down, golden light, nowhere to be.",
        trackIds: ["t3", "t10", "t6"],
        createdAt: Date.now() - 6 * 24 * 3_600_000
      },
      {
        id: uid("pl"),
        name: "Focus Flow",
        description: "No lyrics, no doomscrolling. Just the work.",
        trackIds: ["t5", "t11", "t7"],
        createdAt: Date.now() - 2 * 24 * 3_600_000
      }
    ]
  };
}

export function slugify(value: string): string {
  const base = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);
  return base || "room";
}

type AuthUser = {
  id: string;
  email?: string;
  created_at?: string;
  user_metadata?: Record<string, unknown>;
};

async function profileToUser(authUser: AuthUser): Promise<User> {
  const { data } = await supabase
    .from("profiles")
    .select("username, display_name, emoji, color, created_at")
    .eq("id", authUser.id)
    .maybeSingle();

  const meta = authUser.user_metadata ?? {};
  const fallback = (authUser.email ?? "listener").split("@")[0];
  return {
    id: authUser.id,
    name:
      data?.display_name ??
      (typeof meta.full_name === "string" ? meta.full_name : fallback),
    username:
      data?.username ??
      (typeof meta.username === "string" ? meta.username : fallback),
    email: authUser.email ?? "",
    emoji: data?.emoji ?? "🎧",
    color: data?.color ?? colorFromName(authUser.id),
    joinedAt: data?.created_at ? Date.parse(data.created_at) : Date.now()
  };
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const tabId = useMemo(() => {
    const existing = readJSON<string>(K.tab, "");
    if (existing) return existing;
    const created = uid("tab");
    writeJSON(K.tab, created, "session");
    return created;
  }, []);

  const [account, setAccount] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [library, setLibrary] = useState<Library>({ ...EMPTY_LIBRARY });

  const [rooms, setRooms] = useState<Record<string, Room>>({});

  const [toasts, setToasts] = useState<Toast[]>([]);

  const roomsRef = useRef(rooms);
  const libraryRef = useRef(library);
  const accountRef = useRef(account);
  const loadRoomsRef = useRef<() => void>(() => undefined);
  const playbackChannelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const chatChannelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const loadSeqRef = useRef(0);
  const writeChainRef = useRef<Promise<unknown>>(Promise.resolve());

  const enqueueWrite = useCallback((task: () => Promise<unknown>) => {
    const next = writeChainRef.current.then(task, task);
    writeChainRef.current = next.catch(() => undefined);
    return next;
  }, []);

  useEffect(() => {
    roomsRef.current = rooms;
  }, [rooms]);
  useEffect(() => {
    libraryRef.current = library;
  }, [library]);
  useEffect(() => {
    accountRef.current = account;
  }, [account]);

  // Supabase is the source of truth for accounts.
  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      const authUser = data.session?.user;
      if (!authUser) {
        setAccount(null);
        setAuthLoading(false);
        return;
      }
      profileToUser(authUser).then((user) => {
        if (active) setAccount(user);
        if (active) setAuthLoading(false);
      });
    });

    const { data: auth } = supabase.auth.onAuthStateChange((_event, session) => {
      const authUser = session?.user;
      if (!authUser) {
        setAccount(null);
        setAuthLoading(false);
        return;
      }
      profileToUser(authUser).then((user) => {
        setAccount(user);
        setAuthLoading(false);
      });
    });

    return () => {
      active = false;
      auth.subscription.unsubscribe();
    };
  }, []);

  const libraryFromRow = useCallback((row: Record<string, any>): Track => {
    if (row.youtube_id) {
      const track = trackFromVideoId(row.youtube_id, {
        title: row.title,
        artist: row.artist
      });
      rememberTrack(track);
      return track;
    }
    const existing = TRACK_MAP[row.track_id];
    if (existing) return existing;
    const fallback: Track = {
      id: row.track_id,
      title: row.title ?? row.track_id,
      artist: row.artist ?? "Unknown",
      genres: [],
      mood: "",
      src: row.src ?? "",
      cover: { from: "#7c5cff", to: "#22d3ee", glyph: "🎵" }
    };
    rememberTrack(fallback);
    return fallback;
  }, []);

  const loadLibrary = useCallback(async () => {
    const user = accountRef.current;
    if (!user) {
      libraryRef.current = { ...EMPTY_LIBRARY };
      setLibrary({ ...EMPTY_LIBRARY });
      return;
    }
    try {
      localStorage.removeItem(K.lib(user.id));
    } catch {
      /* ignore */
    }
    const [likesRes, playlistsRes, playlistTracksRes] = await Promise.all([
      supabase.from("likes").select("*").eq("user_id", user.id),
      supabase
        .from("playlists")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),
      supabase.from("playlist_tracks").select("*")
    ]);
    const likedIds = ((likesRes.data ?? []) as Record<string, any>[]).map((row) => {
      const track = libraryFromRow(row);
      return track.id;
    });
    const allPlaylistTracks = (playlistTracksRes.data ?? []) as Record<string, any>[];
    const playlists: Playlist[] = ((playlistsRes.data ?? []) as Record<string, any>[]).map((row) => ({
      id: row.id,
      name: row.name,
      description: row.description ?? "",
      trackIds: allPlaylistTracks
        .filter((entry) => entry.playlist_id === row.id)
        .sort((a, b) => (a.added_at ?? "").localeCompare(b.added_at ?? ""))
        .map((entry) => libraryFromRow(entry).id),
      createdAt: Date.parse(row.created_at) || Date.now()
    }));
    const next: Library = { liked: likedIds, playlists };
    libraryRef.current = next;
    setLibrary(next);
  }, [libraryFromRow]);

  useEffect(() => {
    void loadLibrary();
  }, [account?.id, loadLibrary]);

  const pushToast = useCallback(
    (title: string, message?: string, tone: ToastTone = "info") => {
      const toast: Toast = { id: uid("toast"), title, message, tone };
      setToasts((current) => [...current.slice(-3), toast]);
      window.setTimeout(() => {
        setToasts((current) => current.filter((entry) => entry.id !== toast.id));
      }, 4200);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const persistRooms = useCallback((next: Record<string, Room>) => {
    roomsRef.current = next;
    setRooms(next);
  }, []);

  // Library is stored in Supabase. Clear any old browser-cache copy.
  const persistLibrary = useCallback((_next: Library) => {
    const id = accountRef.current?.id;
    if (!id) return;
    try {
      localStorage.removeItem(K.lib(id));
    } catch {
      /* ignore */
    }
  }, []);

  const trackInfo = useCallback((trackId: string) => {
    const track = TRACK_MAP[trackId];
    return {
      track_id: trackId,
      title: track?.title ?? trackId,
      artist: track?.artist ?? "Unknown",
      youtube_id: track?.youtubeId ?? null,
      src: track?.src ?? null
    };
  }, []);

  const setLibrarySafe = useCallback(
    (updater: (current: Library) => Library) => {
      // Compute from the ref so consecutive calls in one handler see each
      // other's result (e.g. create playlist, then add the song to it).
      const next = updater(libraryRef.current);
      libraryRef.current = next;
      persistLibrary(next);
      setLibrary(next);
    },
    [persistLibrary]
  );

  type DbRow = Record<string, any>;
  type ProfileRow = {
    id: string;
    username: string | null;
    display_name: string | null;
    emoji: string | null;
    color: string | null;
  };

  const loadRooms = useCallback(async () => {
    const seq = ++loadSeqRef.current;
    const { data: roomRows, error } = await supabase
      .from("rooms")
      .select("*")
      .order("created_at", { ascending: false });
    if (error || !roomRows) return;
    if (seq !== loadSeqRef.current) return;

    const ids = (roomRows as DbRow[]).map((row) => row.id as string);
    if (!ids.length) {
      if (seq === loadSeqRef.current) persistRooms({});
      return;
    }
    const [membersRes, messagesRes, queueRes, profilesRes] = await Promise.all([
      supabase.from("room_members").select("*").in("room_id", ids),
      supabase
        .from("messages")
        .select("*")
        .in("room_id", ids)
        .order("created_at", { ascending: true }),
      supabase
        .from("queue_items")
        .select("*")
        .in("room_id", ids)
        .order("position", { ascending: true }),
      supabase.from("profiles").select("id, username, display_name, emoji, color")
    ]);
    // A slower, older read must never overwrite a newer one.
    if (seq !== loadSeqRef.current) return;

    const profiles = new Map<string, ProfileRow>();
    ((profilesRes.data ?? []) as ProfileRow[]).forEach((profile) => {
      profiles.set(profile.id, profile);
    });
    const memberRows = (membersRes.data ?? []) as DbRow[];
    const messageRows = (messagesRes.data ?? []) as DbRow[];
    const queueRows = (queueRes.data ?? []) as DbRow[];
    const me = accountRef.current?.id;

    const next: Record<string, Room> = {};
    (roomRows as DbRow[]).forEach((row) => {
      const dbWhen = Date.parse(row.playing_updated_at) || 0;
      const local = roomsRef.current[row.id];
      // Newest playback timestamp wins. This prevents a DB read that started
      // before a local change from pulling the room back to the previous song.
      const keepLocalPlayback = Boolean(local && local.playingUpdatedAt > dbWhen);
      const host = profiles.get(row.host_id);
      const members: Member[] = memberRows
        .filter((entry) => entry.room_id === row.id)
        .map((entry) => {
          const profile = profiles.get(entry.user_id);
          return {
            id: entry.user_id,
            name: profile?.display_name ?? entry.user_id,
            username: profile?.username ?? "listener",
            emoji: profile?.emoji ?? "🎧",
            color: profile?.color ?? colorFromName(entry.user_id),
            isHost: Boolean(entry.is_host),
            isSelf: entry.user_id === me,
            joinedAt: Date.parse(entry.joined_at) || Date.now()
          };
        });
      const messages: ChatMessage[] = messageRows
        .filter((entry) => entry.room_id === row.id)
        .map((entry) => {
          const profile = profiles.get(entry.user_id);
          return {
            id: entry.id,
            authorId: entry.user_id,
            authorName: profile?.display_name ?? entry.user_id,
            authorEmoji: profile?.emoji ?? "🎧",
            text: entry.body,
            at: Date.parse(entry.created_at) || Date.now()
          };
        });
      const queue: string[] = queueRows
        .filter((entry) => entry.room_id === row.id)
        .map((entry) => {
          if (entry.youtube_id) {
            const track = trackFromVideoId(entry.youtube_id, {
              title: entry.title,
              artist: entry.artist
            });
            rememberTrack(track);
            return track.id;
          }
          return entry.track_id as string;
        });

      if (
        typeof row.track_id === "string" &&
        row.track_id.startsWith("yt_") &&
        !TRACK_MAP[row.track_id]
      ) {
        const videoId = row.track_id.slice(3);
        if (videoId) rememberTrack(trackFromVideoId(videoId));
      }

      next[row.id] = {
        id: row.id,
        name: row.name,
        description: row.description ?? "",
        hostId: row.host_id,
        hostName: host?.display_name ?? row.host_id,
        hostUsername: host?.username ?? "listener",
        genres: row.genres ?? [],
        capacity: row.capacity ?? 10,
        createdAt: Date.parse(row.created_at) || Date.now(),
        updatedAt: Date.parse(row.updated_at) || Date.now(),
        trackId: keepLocalPlayback ? local!.trackId : row.track_id ?? null,
        isPlaying: keepLocalPlayback ? local!.isPlaying : Boolean(row.is_playing),
        position: keepLocalPlayback ? local!.position : row.position ?? 0,
        playingUpdatedAt: keepLocalPlayback
          ? local!.playingUpdatedAt
          : dbWhen || Date.now(),
        queue,
        messages,
        members,
        adminOnly: Boolean(row.admin_only)
      };
    });
    persistRooms(next);
  }, [persistRooms]);

  // Only playback columns change after a room is created. The guard makes sure
  // an older local state can never roll the database back to a previous song.
  const saveRoom = useCallback(async (room: Room) => {
    const when = new Date(room.playingUpdatedAt).toISOString();
    const { error } = await supabase
      .from("rooms")
      .update({
        track_id: room.trackId,
        is_playing: room.isPlaying,
        position: room.position,
        playing_updated_at: when,
        updated_at: new Date().toISOString()
      })
      .eq("id", room.id)
      .lt("playing_updated_at", when);
    if (error) console.error("Could not save playback state", error);
  }, []);

  const saveQueue = useCallback(async (roomId: string, queue: string[]) => {
    await supabase.from("queue_items").delete().eq("room_id", roomId);
    if (!queue.length) return;
    const rows = queue.map((trackId, index) => {
      const track = TRACK_MAP[trackId];
      return {
        room_id: roomId,
        track_id: trackId,
        title: track?.title ?? trackId,
        artist: track?.artist ?? "Unknown",
        youtube_id: track?.youtubeId ?? null,
        src: track?.src ?? null,
        position: index,
        added_by: accountRef.current?.id ?? null
      };
    });
    const { error } = await supabase.from("queue_items").insert(rows);
    if (error) console.error("Could not save queue", error);
  }, []);

  const saveMessages = useCallback(
    async (roomId: string, existing: ChatMessage[], next: ChatMessage[]) => {
      const known = new Set(existing.map((entry) => entry.id));
      const added = next.filter((entry) => !known.has(entry.id));
      if (!added.length) return;
      const { error } = await supabase.from("messages").insert(
        added.map((entry) => ({
          id: entry.id,
          room_id: roomId,
          user_id: entry.authorId,
          body: entry.text,
          created_at: new Date(entry.at).toISOString()
        }))
      );
      if (error) console.error("Could not save messages", error);
    },
    []
  );

  const saveMembers = useCallback(
    async (roomId: string, existing: Member[], next: Member[]) => {
      const uuid = /^[0-9a-f-]{36}$/i;
      const known = new Set(existing.map((entry) => entry.id));
      const current = new Set(next.map((entry) => entry.id));
      const added = next.filter(
        (entry) => !known.has(entry.id) && uuid.test(entry.id)
      );
      const removed = existing.filter(
        (entry) => !current.has(entry.id) && uuid.test(entry.id)
      );
      if (added.length) {
        await supabase.from("room_members").insert(
          added.map((entry) => ({
            room_id: roomId,
            user_id: entry.id,
            is_host: entry.isHost,
            joined_at: new Date(entry.joinedAt).toISOString()
          }))
        );
      }
      if (removed.length) {
        await supabase
          .from("room_members")
          .delete()
          .eq("room_id", roomId)
          .in(
            "user_id",
            removed.map((entry) => entry.id)
          );
      }
    },
    []
  );

  const sendPlayback = useCallback(
    (room: Room) => {
      void playbackChannelRef.current?.send({
        type: "broadcast",
        event: "playback",
        payload: {
          roomId: room.id,
          trackId: room.trackId,
          isPlaying: room.isPlaying,
          position: room.position,
          playingUpdatedAt: room.playingUpdatedAt,
          from: tabId
        }
      });
    },
    [tabId]
  );

  const commitRoom = useCallback(
    (roomId: string, updater: (room: Room) => Room) => {
      const existing = roomsRef.current[roomId];
      if (!existing) return;
      const nextRoom = { ...updater(existing), updatedAt: Date.now() };
      const playbackChanged =
        nextRoom.trackId !== existing.trackId ||
        nextRoom.isPlaying !== existing.isPlaying ||
        nextRoom.position !== existing.position ||
        nextRoom.playingUpdatedAt !== existing.playingUpdatedAt;
      if (playbackChanged) {
        nextRoom.playingUpdatedAt = Math.max(
          nextRoom.playingUpdatedAt,
          existing.playingUpdatedAt + 1
        );
      }
      persistRooms({ ...roomsRef.current, [roomId]: nextRoom });
      if (playbackChanged) {
        sendPlayback(nextRoom);
      }

      // Persist in order: a queued write can never overtake an older one, so
      // the delete/insert cycle in saveQueue cannot leave a torn state behind.
      void enqueueWrite(async () => {
        await saveRoom(nextRoom);
        if (nextRoom.queue !== existing.queue) {
          await saveQueue(roomId, nextRoom.queue);
        }
        if (nextRoom.messages !== existing.messages) {
          await saveMessages(roomId, existing.messages, nextRoom.messages);
        }
        if (nextRoom.members !== existing.members) {
          await saveMembers(roomId, existing.members, nextRoom.members);
        }
      });
    },
    [persistRooms, saveRoom, saveQueue, saveMessages, saveMembers, sendPlayback, enqueueWrite]
  );

  useEffect(() => {
    loadRoomsRef.current = loadRooms;
  }, [loadRooms]);

  useEffect(() => {
    void loadRooms();
  }, [loadRooms, account?.id]);

  useEffect(() => {
    const channel = supabase
      .channel("music2gether-rooms")
      .on("postgres_changes", { event: "*", schema: "public", table: "rooms" }, () =>
        loadRoomsRef.current()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "room_members" },
        () => loadRoomsRef.current()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "messages" },
        () => loadRoomsRef.current()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "queue_items" },
        () => loadRoomsRef.current()
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, []);

  // Instant playback events, independent of database change publication.
  useEffect(() => {
    const channel = supabase
      .channel("music2gether-playback")
      .on("broadcast", { event: "playback" }, ({ payload }) => {
        const data = payload as {
          roomId: string;
          trackId: string | null;
          isPlaying: boolean;
          position: number;
          playingUpdatedAt: number;
          from?: string;
        };
        if (data.from === tabId) return;
        const current = roomsRef.current;
        const existing = current[data.roomId];
        if (!existing) return;
        // Out-of-order events from other devices must not restore an old song.
        if (data.playingUpdatedAt < existing.playingUpdatedAt) return;
        persistRooms({
          ...current,
          [data.roomId]: {
            ...existing,
            trackId: data.trackId,
            isPlaying: data.isPlaying,
            position: data.position,
            playingUpdatedAt: data.playingUpdatedAt,
            updatedAt: Date.now()
          }
        });
      })
      .subscribe();
    playbackChannelRef.current = channel;
    return () => {
      void supabase.removeChannel(channel);
      playbackChannelRef.current = null;
    };
  }, [persistRooms, tabId]);

  // Instant chat over Supabase Realtime (WebSocket-backed broadcast).
  useEffect(() => {
    const channel = supabase
      .channel("music2gether-chat")
      .on("broadcast", { event: "message" }, ({ payload }) => {
        const data = payload as ChatMessage & { roomId?: string; from?: string };
        if (!data?.id || !data.roomId || data.from === tabId) return;
        const current = roomsRef.current;
        const room = current[data.roomId];
        if (!room || room.messages.some((entry) => entry.id === data.id)) return;
        persistRooms({
          ...current,
          [data.roomId]: {
            ...room,
            messages: [...room.messages, data].slice(-200)
          }
        });
      })
      .subscribe();
    chatChannelRef.current = channel;
    return () => {
      void supabase.removeChannel(channel);
      chatChannelRef.current = null;
    };
  }, [persistRooms, tabId]);

  const signIn = useCallback(
    async (email: string, password: string): Promise<JoinResult> => {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password
      });
      if (error) {
        const message = error.message.toLowerCase();
        if (message.includes("invalid") || message.includes("not confirmed")) {
          return { ok: false, error: "Invalid email or password" };
        }
        return { ok: false, error: error.message };
      }
      return { ok: true };
    },
    []
  );

  const signUp = useCallback(
    async (input: {
      name: string;
      username: string;
      email: string;
      password: string;
    }): Promise<JoinResult> => {
      const name = input.name.trim();
      const username = input.username.trim().toLowerCase();
      const email = input.email.trim().toLowerCase();
      if (!name) return { ok: false, error: "Please enter your name." };
      if (!/^[a-z0-9_]{4,20}$/.test(username)) {
        return {
          ok: false,
          error:
            "Username must be 4-20 characters using letters, numbers, and underscores."
        };
      }

      const { data: taken } = await supabase
        .from("profiles")
        .select("id")
        .eq("username", username)
        .maybeSingle();
      if (taken) {
        return {
          ok: false,
          error: "This username is already taken, Please try another one."
        };
      }

      const { data, error } = await supabase.auth.signUp({
        email,
        password: input.password,
        options: { data: { full_name: name, username } }
      });
      if (error) {
        if (error.message.toLowerCase().includes("registered")) {
          return {
            ok: false,
            error: "An account with that email already exists."
          };
        }
        return { ok: false, error: error.message };
      }
      if (!data.session) {
        return {
          ok: false,
          error: "Check your email to confirm your account, then sign in."
        };
      }
      return { ok: true };
    },
    []
  );

  const googleSignIn = useCallback(
    async (redirectTo = "/home"): Promise<JoinResult> => {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}${redirectTo}` }
      });
      if (error) return { ok: false, error: error.message };
      return { ok: true };
    },
    []
  );

  const signOut = useCallback(() => {
    void supabase.auth.signOut();
    setAccount(null);
    libraryRef.current = { ...EMPTY_LIBRARY };
    setLibrary({ ...EMPTY_LIBRARY });
  }, []);

  const toggleLike = useCallback(
    (trackId: string) => {
      let likedNow = false;
      setLibrarySafe((current) => {
        const liked = current.liked.includes(trackId);
        likedNow = !liked;
        return {
          ...current,
          liked: liked
            ? current.liked.filter((id) => id !== trackId)
            : [trackId, ...current.liked]
        };
      });
      const user = accountRef.current;
      if (user) {
        void enqueueWrite(async () => {
          if (likedNow) {
            const { error } = await supabase.from("likes").insert({
              user_id: user.id,
              ...trackInfo(trackId),
              created_at: new Date().toISOString()
            });
            if (error) console.error("Could not save like", error);
          } else {
            const { error } = await supabase
              .from("likes")
              .delete()
              .eq("user_id", user.id)
              .eq("track_id", trackId);
            if (error) console.error("Could not remove like", error);
          }
        });
      }
      return likedNow;
    },
    [setLibrarySafe, enqueueWrite, trackInfo]
  );

  const isLiked = useCallback(
    (trackId: string) => libraryRef.current.liked.includes(trackId),
    []
  );

  const createPlaylist = useCallback(
    (name: string, description: string): Playlist | null => {
      const trimmed = name.trim();
      if (!trimmed) return null;
      const playlist: Playlist = {
        id: crypto.randomUUID?.() ?? uid("pl"),
        name: trimmed,
        description: description.trim(),
        trackIds: [],
        createdAt: Date.now()
      };
      setLibrarySafe((current) => ({
        ...current,
        playlists: [playlist, ...current.playlists]
      }));
      const user = accountRef.current;
      if (user) {
        void enqueueWrite(async () => {
          const { error } = await supabase.from("playlists").insert({
            id: playlist.id,
            user_id: user.id,
            name: playlist.name,
            description: playlist.description,
            created_at: new Date(playlist.createdAt).toISOString()
          });
          if (error) console.error("Could not create playlist", error);
        });
      }
      return playlist;
    },
    [setLibrarySafe, enqueueWrite]
  );

  const addToPlaylist = useCallback(
    (id: string, trackId: string): boolean => {
      let added = false;
      setLibrarySafe((current) => ({
        ...current,
        playlists: current.playlists.map((playlist) => {
          if (playlist.id !== id) return playlist;
          if (playlist.trackIds.includes(trackId)) return playlist;
          added = true;
          return {
            ...playlist,
            trackIds: [...playlist.trackIds, trackId]
          };
        })
      }));
      if (added) {
        void enqueueWrite(async () => {
          const { error } = await supabase.from("playlist_tracks").upsert({
            playlist_id: id,
            ...trackInfo(trackId),
            added_at: new Date().toISOString()
          });
          if (error) console.error("Could not add playlist track", error);
        });
      }
      return added;
    },
    [setLibrarySafe, enqueueWrite, trackInfo]
  );

  const isMemberOf = useCallback(
    (roomId: string) => {
      const id = accountRef.current?.id;
      return Boolean(
        id && roomsRef.current[roomId]?.members.some((entry) => entry.id === id)
      );
    },
    []
  );

  const createRoom = useCallback(
    (input: CreateRoomInput): { room?: Room; error?: string } => {
      const user = accountRef.current;
      if (!user) return { error: "Please log in first." };
      const name = input.name.trim();
      const description = input.description.trim();
      if (!name) return { error: "Please enter a room name." };
      if (description.length < 4) {
        return { error: "Please enter a proper description for the room" };
      }
      const now = Date.now();
      let id = slugify(name);
      if (roomsRef.current[id]) {
        id = `${id}-${Math.random().toString(36).slice(2, 5)}`;
      }
      const me: Member = {
        id: user.id,
        name: user.name,
        username: user.username,
        emoji: user.emoji,
        color: user.color,
        isHost: true,
        isSelf: true,
        joinedAt: now
      };
      const room: Room = {
        id,
        name,
        description,
        hostId: user.id,
        hostName: user.name,
        hostUsername: user.username,
        genres: input.genres,
        capacity: input.capacity,
        createdAt: now,
        updatedAt: now,
        // New rooms start empty — members add the music themselves.
        trackId: null,
        isPlaying: false,
        position: 0,
        playingUpdatedAt: now,
        queue: [],
        messages: [],
        members: [me],
        adminOnly: false
      };
      persistRooms({ ...roomsRef.current, [id]: room });
      void (async () => {
        const { error } = await supabase.from("rooms").insert({
          id,
          name,
          description,
          host_id: user.id,
          genres: input.genres,
          capacity: input.capacity,
          track_id: null,
          is_playing: false,
          position: 0,
          playing_updated_at: new Date(now).toISOString(),
          admin_only: false,
          created_at: new Date(now).toISOString(),
          updated_at: new Date(now).toISOString()
        });
        if (error) {
          console.error("Could not create room", error);
          return;
        }
        await supabase.from("room_members").insert({
          room_id: id,
          user_id: user.id,
          is_host: true,
          joined_at: new Date(now).toISOString()
        });
      })();
      return { room };
    },
    [persistRooms]
  );

  const joinRoom = useCallback(
    async (roomId: string): Promise<JoinResult> => {
      const room = roomsRef.current[roomId];
      if (!room) return { ok: false, error: "That room doesn't exist any more." };
      const user = accountRef.current;
      if (!user) return { ok: false, error: "Please log in first." };
      const already = room.members.find((entry) => entry.id === user.id);
      if (!already && room.members.length >= room.capacity) {
        return { ok: false, error: "This room is full right now." };
      }
      if (!already) {
        const { error } = await supabase.from("room_members").insert({
          room_id: roomId,
          user_id: user.id,
          is_host: false,
          joined_at: new Date().toISOString()
        });
        if (error) {
          return { ok: false, error: error.message || "Could not join this room." };
        }
      }
      await loadRooms();
      return { ok: true };
    },
    [loadRooms]
  );

  const leaveRoom = useCallback(
    async (roomId: string): Promise<void> => {
      const user = accountRef.current;
      const room = roomsRef.current[roomId];
      if (!user || !room) return;

      // Update local state first so the member count reacts immediately.
      if (room.hostId === user.id) {
        const next = { ...roomsRef.current };
        delete next[roomId];
        persistRooms(next);
      } else {
        persistRooms({
          ...roomsRef.current,
          [roomId]: {
            ...room,
            members: room.members.filter((entry) => entry.id !== user.id)
          }
        });
      }

      if (room.hostId === user.id) {
        const { error } = await supabase.from("rooms").delete().eq("id", roomId);
        if (error) console.error("Could not close room", error);
      } else {
        const { error } = await supabase
          .from("room_members")
          .delete()
          .eq("room_id", roomId)
          .eq("user_id", user.id);
        if (error) console.error("Could not leave room", error);
      }
      await loadRooms();
    },
    [loadRooms, persistRooms]
  );

  const removeMember = useCallback(
    async (roomId: string, memberId: string): Promise<JoinResult> => {
      const user = accountRef.current;
      const room = roomsRef.current[roomId];
      if (!user || !room) return { ok: false, error: "Room no longer exists." };
      if (room.hostId !== user.id) {
        return { ok: false, error: "Only the host can remove members." };
      }
      if (memberId === user.id) {
        return { ok: false, error: "The host cannot remove themselves. Leave the room to close it." };
      }
      const { error } = await supabase
        .from("room_members")
        .delete()
        .eq("room_id", roomId)
        .eq("user_id", memberId);
      if (error) return { ok: false, error: error.message };
      await loadRooms();
      return { ok: true };
    },
    [loadRooms]
  );

  const deleteRoom = useCallback(
    async (roomId: string): Promise<JoinResult> => {
      const user = accountRef.current;
      const room = roomsRef.current[roomId];
      if (!user || !room) return { ok: false, error: "Room no longer exists." };
      if (room.hostId !== user.id) {
        return { ok: false, error: "Only the host can delete this room." };
      }
      const { error } = await supabase.from("rooms").delete().eq("id", roomId);
      if (error) return { ok: false, error: error.message };
      const next = { ...roomsRef.current };
      delete next[roomId];
      persistRooms(next);
      await loadRooms();
      return { ok: true };
    },
    [loadRooms, persistRooms]
  );

  const updateRoom = useCallback(
    (roomId: string, patch: RoomPatch) => {
      commitRoom(roomId, (current) => ({ ...current, ...patch }));
    },
    [commitRoom]
  );

  const sendMessage = useCallback(
    (roomId: string, text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      const user = accountRef.current;
      if (!user) return;
      const message: ChatMessage = {
        id: crypto.randomUUID?.() ?? uid("msg"),
        authorId: user.id,
        authorName: user.name,
        authorEmoji: user.emoji,
        text: trimmed.slice(0, 400),
        at: Date.now()
      };
      void chatChannelRef.current?.send({
        type: "broadcast",
        event: "message",
        payload: { ...message, roomId, from: tabId }
      });
      commitRoom(roomId, (current) => ({
        ...current,
        messages: [...current.messages, message].slice(-200)
      }));
    },
    [commitRoom, tabId]
  );

  const addToQueue = useCallback(
    (roomId: string, trackId: string, mode: "next" | "last") => {
      commitRoom(roomId, (current) => {
        const queue =
          mode === "next"
            ? [trackId, ...current.queue.filter((id) => id !== trackId)]
            : [...current.queue.filter((id) => id !== trackId), trackId];
        const user = accountRef.current;
        const canControl = !current.adminOnly || current.hostId === user?.id;
        // In an empty room, adding a song should start the music immediately.
        if (!current.trackId && canControl) {
          return {
            ...current,
            trackId,
            queue: current.queue.filter((id) => id !== trackId),
            isPlaying: true,
            position: 0,
            playingUpdatedAt: Date.now()
          };
        }
        return { ...current, queue };
      });
    },
    [commitRoom]
  );

  const removeFromQueue = useCallback(
    (roomId: string, index: number) => {
      commitRoom(roomId, (current) => ({
        ...current,
        queue: current.queue.filter((_, i) => i !== index)
      }));
    },
    [commitRoom]
  );

  const playTrack = useCallback(
    (roomId: string, trackId: string, options?: { queue?: string[] }) => {
      if (!TRACK_MAP[trackId]) return;
      commitRoom(roomId, (current) => ({
        ...current,
        trackId,
        isPlaying: true,
        position: 0,
        playingUpdatedAt: Date.now(),
        queue: options?.queue ?? current.queue.filter((id) => id !== trackId)
      }));
    },
    [commitRoom]
  );

  const nextTrack = useCallback(
    (roomId: string, auto = false) => {
      commitRoom(roomId, (current) => {
        if (!current.queue.length) {
          if (auto) {
            return {
              ...current,
              isPlaying: false,
              position: 0,
              playingUpdatedAt: Date.now()
            };
          }
          return current;
        }
        const [next, ...rest] = current.queue;
        return {
          ...current,
          trackId: next,
          queue: rest,
          isPlaying: true,
          position: 0,
          playingUpdatedAt: Date.now()
        };
      });
    },
    [commitRoom]
  );

  const prevTrack = useCallback(
    (roomId: string) => {
      commitRoom(roomId, (current) => ({
        ...current,
        position: 0,
        playingUpdatedAt: Date.now()
      }));
    },
    [commitRoom]
  );

  const togglePlay = useCallback(
    (roomId: string) => {
      commitRoom(roomId, (current) => {
        if (!current.trackId) return current;
        return {
          ...current,
          isPlaying: !current.isPlaying,
          position: current.position,
          playingUpdatedAt: Date.now()
        };
      });
    },
    [commitRoom]
  );

  const seek = useCallback(
    (roomId: string, seconds: number) => {
      commitRoom(roomId, (current) => ({
        ...current,
        position: Math.max(0, seconds),
        playingUpdatedAt: Date.now()
      }));
    },
    [commitRoom]
  );

  const roomList = useMemo(() => Object.values(rooms), [rooms]);

  const value: StoreValue = {
    account,
    authLoading,
    tabId,
    library,
    toggleLike,
    isLiked,
    createPlaylist,
    addToPlaylist,
    rooms,
    roomList,
    createRoom,
    joinRoom,
    leaveRoom,
    removeMember,
    deleteRoom,
    updateRoom,
    sendMessage,
    addToQueue,
    removeFromQueue,
    playTrack,
    nextTrack,
    prevTrack,
    togglePlay,
    seek,
    isMemberOf,
    refreshRooms: loadRooms,
    signIn,
    signUp,
    googleSignIn,
    signOut,
    toasts,
    pushToast,
    dismissToast
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const context = useContext(StoreContext);
  if (!context) throw new Error("useStore must be used inside StoreProvider");
  return context;
}

export type { CreateRoomInput };

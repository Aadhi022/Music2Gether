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
import {
  AVATAR_EMOJIS,
  DEMO_ACCOUNT,
  SEED_USERNAMES,
  TRACKS,
  TRACK_MAP,
  createSeedRooms
} from "./data";
import type {
  ChatMessage,
  Library,
  Member,
  Playlist,
  Room,
  RoomPatch,
  Toast,
  ToastTone,
  User
} from "./types";
import {
  colorFromName,
  readJSON,
  removeStored,
  shuffleArray,
  uid,
  writeJSON
} from "./utils";

const K = {
  rooms: "m2g.rooms.v2",
  account: "m2g.account.v1",
  accounts: "m2g.accounts.v1",
  tab: "m2g.tab.v1",
  lib: (id: string) => `m2g.library.v1.${id}`
};

const EMPTY_LIBRARY: Library = { liked: [], playlists: [] };

type StoredAccount = { email: string; password: string; user: User };

type CreateRoomInput = {
  name: string;
  description: string;
  genres: string[];
  capacity: number;
};

type JoinResult = { ok: boolean; error?: string };

type StoreValue = {
  account: User | null;
  tabId: string;
  library: Library;
  toggleLike: (trackId: string) => boolean;
  isLiked: (trackId: string) => boolean;
  createPlaylist: (name: string, description: string) => Playlist | null;
  addToPlaylist: (id: string, trackId: string) => boolean;
  rooms: Record<string, Room>;
  roomList: Room[];
  createRoom: (input: CreateRoomInput) => { room?: Room; error?: string };
  joinRoom: (roomId: string) => JoinResult;
  leaveRoom: (roomId: string) => void;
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
  signIn: (email: string, password: string) => JoinResult;
  signUp: (input: {
    name: string;
    username: string;
    email: string;
    password: string;
  }) => JoinResult;
  googleSignIn: () => void;
  signOut: () => void;
  toasts: Toast[];
  pushToast: (title: string, message?: string, tone?: ToastTone) => void;
  dismissToast: (id: string) => void;
};

const StoreContext = createContext<StoreValue | null>(null);

function seedAccounts(): StoredAccount[] {
  const existing = readJSON<StoredAccount[]>(K.accounts, []);
  if (existing.some((entry) => entry.email === DEMO_ACCOUNT.email)) return existing;
  const demo: StoredAccount = {
    email: DEMO_ACCOUNT.email,
    password: DEMO_ACCOUNT.password,
    user: {
      id: "u_ava",
      name: DEMO_ACCOUNT.name,
      username: DEMO_ACCOUNT.username,
      email: DEMO_ACCOUNT.email,
      emoji: DEMO_ACCOUNT.emoji,
      color: colorFromName(DEMO_ACCOUNT.username),
      joinedAt: Date.now() - 40 * 24 * 3_600_000
    }
  };
  const next = [...existing, demo];
  writeJSON(K.accounts, next);
  return next;
}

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

export function StoreProvider({ children }: { children: ReactNode }) {
  const tabId = useMemo(() => {
    const existing = readJSON<string>(K.tab, "");
    if (existing) return existing;
    const created = uid("tab");
    writeJSON(K.tab, created, "session");
    return created;
  }, []);

  const [account, setAccount] = useState<User | null>(() => {
    seedAccounts();
    return readJSON<User | null>(K.account, null);
  });

  const [library, setLibrary] = useState<Library>(() => {
    const stored = account ? readJSON<Library | null>(K.lib(account.id), null) : null;
    return stored ?? (account ? defaultLibraryFor(account.id) : { ...EMPTY_LIBRARY });
  });

  const [rooms, setRooms] = useState<Record<string, Room>>(() => {
    const stored = readJSON<Record<string, Room> | null>(K.rooms, null);
    if (stored && Object.keys(stored).length) return stored;
    const seeded = createSeedRooms();
    writeJSON(K.rooms, seeded);
    return seeded;
  });

  const [toasts, setToasts] = useState<Toast[]>([]);

  const roomsRef = useRef(rooms);
  const libraryRef = useRef(library);
  const accountRef = useRef(account);
  const channelRef = useRef<BroadcastChannel | null>(null);

  useEffect(() => {
    roomsRef.current = rooms;
  }, [rooms]);
  useEffect(() => {
    libraryRef.current = library;
  }, [library]);
  useEffect(() => {
    accountRef.current = account;
  }, [account]);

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
    writeJSON(K.rooms, next);
  }, []);

  const persistLibrary = useCallback((next: Library) => {
    if (accountRef.current) writeJSON(K.lib(accountRef.current.id), next);
  }, []);

  const setLibrarySafe = useCallback(
    (updater: (current: Library) => Library) => {
      setLibrary((current) => {
        const next = updater(current);
        persistLibrary(next);
        return next;
      });
    },
    [persistLibrary]
  );

  const broadcast = useCallback((message: unknown) => {
    try {
      channelRef.current?.postMessage(message);
    } catch {
      /* channel closed */
    }
  }, []);

  const commitRoom = useCallback(
    (roomId: string, updater: (room: Room) => Room, silent = false) => {
      setRooms((current) => {
        const existing = current[roomId];
        if (!existing) return current;
        const nextRoom = { ...updater(existing), updatedAt: Date.now() };
        const next = { ...current, [roomId]: nextRoom };
        persistRooms(next);
        if (!silent) broadcast({ type: "room", room: nextRoom, from: tabId });
        return next;
      });
    },
    [broadcast, persistRooms, tabId]
  );

  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const channel = new BroadcastChannel("music2gather");
    channelRef.current = channel;
    channel.onmessage = (event: MessageEvent) => {
      const data = event.data as
        | { type: "room"; room: Room; from: string }
        | { type: "rooms"; rooms: Record<string, Room> }
        | undefined;
      if (!data || ("from" in data && data.from === tabId)) return;
      if (data.type === "room") {
        setRooms((current) => {
          if (!current[data.room.id]) return current;
          const next = { ...current, [data.room.id]: data.room };
          persistRooms(next);
          return next;
        });
      }
      if (data.type === "rooms") {
        setRooms(data.rooms);
        persistRooms(data.rooms);
      }
    };
    return () => {
      channel.close();
      channelRef.current = null;
    };
  }, [persistRooms, tabId]);

  const adoptAccount = useCallback((user: User) => {
    const nextLibrary =
      readJSON<Library | null>(K.lib(user.id), null) ?? defaultLibraryFor(user.id);
    writeJSON(K.lib(user.id), nextLibrary);
    setLibrary(nextLibrary);
    setAccount(user);
    writeJSON(K.account, user, "local");
  }, []);

  const signIn = useCallback(
    (email: string, password: string): JoinResult => {
      const normalized = email.trim().toLowerCase();
      const accounts = seedAccounts();
      const found = accounts.find(
        (entry) => entry.email.toLowerCase() === normalized
      );
      if (!found || found.password !== password) {
        return { ok: false, error: "Invalid email or password" };
      }
      adoptAccount(found.user);
      return { ok: true };
    },
    [adoptAccount]
  );

  const signUp = useCallback(
    (input: {
      name: string;
      username: string;
      email: string;
      password: string;
    }): JoinResult => {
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
      const accounts = seedAccounts();
      if (
        SEED_USERNAMES.includes(username) ||
        accounts.some((entry) => entry.user.username === username)
      ) {
        return {
          ok: false,
          error: "This username is already taken, Please try another one."
        };
      }
      if (accounts.some((entry) => entry.email.toLowerCase() === email)) {
        return {
          ok: false,
          error: "An account with that email already exists."
        };
      }
      const user: User = {
        id: uid("u"),
        name,
        username,
        email,
        emoji: AVATAR_EMOJIS[Math.floor(Math.random() * AVATAR_EMOJIS.length)],
        color: colorFromName(username),
        joinedAt: Date.now()
      };
      writeJSON(K.accounts, [
        ...accounts,
        { email, password: input.password, user }
      ]);
      adoptAccount(user);
      return { ok: true };
    },
    [adoptAccount]
  );

  const googleSignIn = useCallback(() => {
    const accounts = seedAccounts();
    const demo = accounts.find(
      (entry) => entry.email === DEMO_ACCOUNT.email
    );
    if (demo) adoptAccount(demo.user);
  }, [adoptAccount]);

  const signOut = useCallback(() => {
    removeStored(K.account);
    setAccount(null);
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
      return likedNow;
    },
    [setLibrarySafe]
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
        id: uid("pl"),
        name: trimmed,
        description: description.trim(),
        trackIds: [],
        createdAt: Date.now()
      };
      setLibrarySafe((current) => ({
        ...current,
        playlists: [playlist, ...current.playlists]
      }));
      return playlist;
    },
    [setLibrarySafe]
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
      return added;
    },
    [setLibrarySafe]
  );

  const isMemberOf = useCallback(
    (roomId: string) =>
      Boolean(
        roomsRef.current[roomId]?.members.some((entry) => entry.id === tabId)
      ),
    [tabId]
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
      const startTrack = shuffleArray(TRACKS)[0];
      const pool = shuffleArray(
        TRACKS.filter((track) => track.id !== startTrack.id)
      ).slice(0, 3);
      const me: Member = {
        id: tabId,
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
        trackId: startTrack.id,
        isPlaying: true,
        position: 0,
        playingUpdatedAt: now,
        queue: pool.map((track) => track.id),
        messages: [],
        members: [me],
        adminOnly: false
      };
      setRooms((current) => {
        const next = { ...current, [id]: room };
        persistRooms(next);
        broadcast({ type: "room", room, from: tabId });
        return next;
      });
      return { room };
    },
    [broadcast, persistRooms, tabId]
  );

  const joinRoom = useCallback(
    (roomId: string): JoinResult => {
      const room = roomsRef.current[roomId];
      if (!room) return { ok: false, error: "That room doesn't exist any more." };
      const user = accountRef.current;
      if (!user) return { ok: false, error: "Please log in first." };
      const already = room.members.find((entry) => entry.id === tabId);
      if (!already && room.members.length >= room.capacity) {
        return { ok: false, error: "This room is full right now." };
      }
      commitRoom(roomId, (current) => {
        if (current.members.some((entry) => entry.id === tabId)) {
          return {
            ...current,
            members: current.members.map((entry) =>
              entry.id === tabId
                ? {
                    ...entry,
                    name: user.name,
                    username: user.username,
                    emoji: user.emoji,
                    color: user.color
                  }
                : entry
            )
          };
        }
        const me: Member = {
          id: tabId,
          name: user.name,
          username: user.username,
          emoji: user.emoji,
          color: user.color,
          isHost: false,
          isSelf: true,
          joinedAt: Date.now()
        };
        return { ...current, members: [...current.members, me] };
      });
      return { ok: true };
    },
    [commitRoom, tabId]
  );

  const leaveRoom = useCallback(
    (roomId: string) => {
      commitRoom(roomId, (current) => ({
        ...current,
        members: current.members.filter((entry) => entry.id !== tabId)
      }));
    },
    [commitRoom, tabId]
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
        id: uid("msg"),
        authorId: tabId,
        authorName: user.name,
        authorEmoji: user.emoji,
        text: trimmed.slice(0, 400),
        at: Date.now()
      };
      commitRoom(roomId, (current) => ({
        ...current,
        messages: [...current.messages, message].slice(-200)
      }));
    },
    [commitRoom, tabId]
  );

  const addToQueue = useCallback(
    (roomId: string, trackId: string, mode: "next" | "last") => {
      commitRoom(roomId, (current) => ({
        ...current,
        queue:
          mode === "next"
            ? [trackId, ...current.queue.filter((id) => id !== trackId)]
            : [...current.queue.filter((id) => id !== trackId), trackId]
      }));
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

  useEffect(() => {
    const onPageHide = () => {
      const currentRooms = roomsRef.current;
      let changed = false;
      const next: Record<string, Room> = {};
      Object.values(currentRooms).forEach((room) => {
        if (room.members.some((entry) => entry.id === tabId)) {
          changed = true;
          next[room.id] = {
            ...room,
            members: room.members.filter((entry) => entry.id !== tabId)
          };
        } else {
          next[room.id] = room;
        }
      });
      if (changed) writeJSON(K.rooms, next);
    };
    window.addEventListener("pagehide", onPageHide);
    return () => window.removeEventListener("pagehide", onPageHide);
  }, [tabId]);

  const roomList = useMemo(() => Object.values(rooms), [rooms]);

  const value: StoreValue = {
    account,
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

export type Cover = { from: string; to: string; glyph: string };

export type Track = {
  id: string;
  title: string;
  artist: string;
  genres: string[];
  mood: string;
  src: string;
  youtubeId?: string;
  cover: Cover;
};

export type Member = {
  id: string;
  name: string;
  username: string;
  emoji: string;
  color: string;
  isHost: boolean;
  isSelf: boolean;
  joinedAt: number;
};

export type ChatMessage = {
  id: string;
  authorId: string;
  authorName: string;
  authorEmoji: string;
  text: string;
  at: number;
};

export type Room = {
  id: string;
  name: string;
  description: string;
  hostId: string;
  hostName: string;
  hostUsername: string;
  genres: string[];
  capacity: number;
  createdAt: number;
  updatedAt: number;
  trackId: string | null;
  isPlaying: boolean;
  position: number;
  playingUpdatedAt: number;
  queue: string[];
  messages: ChatMessage[];
  members: Member[];
  adminOnly: boolean;
};

export type User = {
  id: string;
  name: string;
  username: string;
  email: string;
  emoji: string;
  color: string;
  joinedAt: number;
};

export type Playlist = {
  id: string;
  name: string;
  description: string;
  trackIds: string[];
  createdAt: number;
};

export type Library = {
  liked: string[];
  playlists: Playlist[];
};

export type ToastTone = "success" | "error" | "info";
export type Toast = { id: string; title: string; message?: string; tone: ToastTone };

export type RoomPatch = Partial<
  Pick<
    Room,
    | "name"
    | "description"
    | "genres"
    | "capacity"
    | "adminOnly"
    | "trackId"
    | "isPlaying"
    | "position"
    | "playingUpdatedAt"
    | "queue"
  >
>;

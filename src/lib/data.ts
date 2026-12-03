import type { ChatMessage, Member, Room, Track } from "./types";
import { colorFromName, uid } from "./utils";

const audio = (n: number) =>
  `https://www.soundhelix.com/examples/mp3/SoundHelix-Song-${n}.mp3`;

export const TRACKS: Track[] = [
  {
    id: "t1",
    title: "Neon Monsoon",
    artist: "Aria Vale",
    genres: ["Pop", "Electronic"],
    mood: "Feelgood",
    src: audio(1),
    cover: { from: "#7c5cff", to: "#22d3ee", glyph: "🌊" }
  },
  {
    id: "t2",
    title: "Paper Moon Drive",
    artist: "The Lumen",
    genres: ["Rock", "Popular"],
    mood: "Drive",
    src: audio(2),
    cover: { from: "#ff5c8a", to: "#ffb45c", glyph: "🌙" }
  },
  {
    id: "t3",
    title: "Saffron Sky",
    artist: "Rohan & The Tide",
    genres: ["Jazz", "Classical"],
    mood: "Sunset",
    src: audio(3),
    cover: { from: "#f97316", to: "#facc15", glyph: "🌅" }
  },
  {
    id: "t4",
    title: "Electric Bloom",
    artist: "Kira Nova",
    genres: ["Electronic", "Dance"],
    mood: "Energy",
    src: audio(4),
    cover: { from: "#22d3ee", to: "#a3e635", glyph: "⚡" }
  },
  {
    id: "t5",
    title: "Slow Motion Rain",
    artist: "Moss & Ember",
    genres: ["Jazz", "Disco"],
    mood: "Focus",
    src: audio(5),
    cover: { from: "#64748b", to: "#38bdf8", glyph: "🌧️" }
  },
  {
    id: "t6",
    title: "Golden Hour Rush",
    artist: "Coastline",
    genres: ["Pop", "Dance"],
    mood: "Feelgood",
    src: audio(6),
    cover: { from: "#fbbf24", to: "#fb7185", glyph: "✨" }
  },
  {
    id: "t7",
    title: "Midnight Chai",
    artist: "Ayaan Rao",
    genres: ["Jazz", "Classical"],
    mood: "Night",
    src: audio(7),
    cover: { from: "#8b5cf6", to: "#f472b6", glyph: "🍵" }
  },
  {
    id: "t8",
    title: "Velvet Static",
    artist: "NOVAE",
    genres: ["Disco", "Techno"],
    mood: "Night",
    src: audio(8),
    cover: { from: "#ec4899", to: "#8b5cf6", glyph: "🪩" }
  },
  {
    id: "t9",
    title: "Ocean Between Us",
    artist: "Lila Grey",
    genres: ["Pop", "Country"],
    mood: "Romantic",
    src: audio(9),
    cover: { from: "#0ea5e9", to: "#a78bfa", glyph: "🫧" }
  },
  {
    id: "t10",
    title: "Northbound",
    artist: "Juniper Lane",
    genres: ["Rock", "Country"],
    mood: "Drive",
    src: audio(10),
    cover: { from: "#34d399", to: "#0ea5e9", glyph: "🛣️" }
  },
  {
    id: "t11",
    title: "Bloom at Dawn",
    artist: "Sana",
    genres: ["Classical", "Jazz"],
    mood: "Focus",
    src: audio(11),
    cover: { from: "#a3e635", to: "#22d3ee", glyph: "🌱" }
  },
  {
    id: "t12",
    title: "Firefly Lane",
    artist: "Juniper",
    genres: ["Country", "Popular"],
    mood: "Feelgood",
    src: audio(12),
    cover: { from: "#facc15", to: "#a3e635", glyph: "🪄" }
  }
];

export const TRACK_MAP: Record<string, Track> = Object.fromEntries(
  TRACKS.map((track) => [track.id, track])
);

export const GENRES = [
  "Rock",
  "Pop",
  "Hip Hop",
  "Country",
  "Popular",
  "Dance",
  "Electronic",
  "Jazz",
  "Classical",
  "Disco",
  "Techno",
  "Heavy Metal"
];

export const CAPACITIES = [2, 5, 10, 50, 100];

export const AVATAR_EMOJIS = [
  "🎧",
  "🎵",
  "🎸",
  "🎹",
  "🎤",
  "🪩",
  "🌙",
  "🌸",
  "🦊",
  "🐳",
  "🪐",
  "🍄",
  "☕",
  "🌊",
  "⚡",
  "🪄"
];

type SeedUser = {
  id: string;
  name: string;
  username: string;
  emoji: string;
};

const SEED_USERS: SeedUser[] = [
  { id: "u_maya", name: "Maya Kapoor", username: "maya", emoji: "🌸" },
  { id: "u_arjun", name: "Arjun Mehta", username: "arjun", emoji: "🎸" },
  { id: "u_kira", name: "Kira Nova", username: "kira", emoji: "⚡" },
  { id: "u_lila", name: "Lila Grey", username: "lila", emoji: "🌊" },
  { id: "u_sana", name: "Sana Iqbal", username: "sana", emoji: "🌱" },
  { id: "u_coast", name: "Noah Coast", username: "coast", emoji: "🌅" },
  { id: "u_ayaan", name: "Ayaan Rao", username: "ayaan", emoji: "☕" },
  { id: "u_juniper", name: "Juniper Lane", username: "juniper", emoji: "🪄" }
];

export const SEED_USERNAMES = SEED_USERS.map((user) => user.username);

export const DEMO_ACCOUNT = {
  email: "ava@music2gather.app",
  password: "gather123",
  name: "Ava Sharma",
  username: "ava",
  emoji: "🎧"
};

function member(user: SeedUser, joinedAt: number, isHost = false): Member {
  return {
    id: `${user.id}_${joinedAt}`,
    name: user.name,
    username: user.username,
    emoji: user.emoji,
    color: colorFromName(user.username),
    isHost,
    isSelf: false,
    joinedAt
  };
}

function msg(user: SeedUser, text: string, minutesAgo: number): ChatMessage {
  return {
    id: uid("msg"),
    authorId: user.id,
    authorName: user.name,
    authorEmoji: user.emoji,
    text,
    at: Date.now() - minutesAgo * 60_000
  };
}

function makeRoom(input: {
  id: string;
  name: string;
  description: string;
  host: SeedUser;
  genres: string[];
  capacity: number;
  trackId: string;
  queue: string[];
  listeners: SeedUser[];
  messages: ChatMessage[];
  position: number;
  createdAt: number;
}): Room {
  const now = Date.now();
  const members: Member[] = [
    member(input.host, input.createdAt, true),
    ...input.listeners.map((user, index) =>
      member(user, input.createdAt + (index + 1) * 60_000)
    )
  ];
  return {
    id: input.id,
    name: input.name,
    description: input.description,
    hostId: input.host.id,
    hostName: input.host.name,
    hostUsername: input.host.username,
    genres: input.genres,
    capacity: input.capacity,
    createdAt: input.createdAt,
    updatedAt: now,
    trackId: input.trackId,
    isPlaying: true,
    position: input.position,
    playingUpdatedAt: now - input.position * 1000,
    queue: input.queue,
    messages: input.messages,
    members,
    adminOnly: false
  };
}

export function createSeedRooms(): Record<string, Room> {
  const [maya, arjun, kira, lila, sana, coast, ayaan, juniper] = SEED_USERS;
  const hour = 3_600_000;
  const rooms: Room[] = [
    makeRoom({
      id: "late-night-jazz",
      name: "Late Night Jazz",
      description: "Soft horns for slow thoughts. Bring tea, stay a while. ☕",
      host: maya,
      genres: ["Jazz", "Classical"],
      capacity: 50,
      trackId: "t5",
      queue: ["t7", "t11", "t3"],
      listeners: [juniper, ayaan, sana],
      messages: [
        msg(juniper, "this rain track is exactly what my brain needed 🌧️", 14),
        msg(ayaan, "chai is brewing, headphones are on", 11),
        msg(maya, "welcome in! queue is open — drop something soft", 8)
      ],
      position: 84,
      createdAt: Date.now() - 30 * hour
    }),
    makeRoom({
      id: "indie-sunrise",
      name: "Indie Sunrise",
      description: "Gentle guitars, big feelings. Perfect for a slow morning.",
      host: arjun,
      genres: ["Rock", "Popular"],
      capacity: 10,
      trackId: "t2",
      queue: ["t10", "t9", "t12"],
      listeners: [lila, coast],
      messages: [
        msg(lila, "that chorus though 😭", 22),
        msg(arjun, "adding Northbound next, it fits the mood", 19),
        msg(coast, "morning everyone ☀️", 6)
      ],
      position: 123,
      createdAt: Date.now() - 52 * hour
    }),
    makeRoom({
      id: "electric-bloom",
      name: "Electric Bloom",
      description: "High-energy synths until the sun comes up. Dance floor optional.",
      host: kira,
      genres: ["Electronic", "Dance"],
      capacity: 100,
      trackId: "t4",
      queue: ["t8", "t6", "t1"],
      listeners: [arjun, juniper, coast, ayaan],
      messages: [
        msg(coast, "turn it UP ⚡", 9),
        msg(kira, "drop incoming in 3... 2...", 7),
        msg(juniper, "my neighbours are going to love me", 4)
      ],
      position: 47,
      createdAt: Date.now() - 12 * hour
    }),
    makeRoom({
      id: "acoustic-corner",
      name: "Acoustic Corner",
      description: "Small room, big feelings. Unplugged songs and quiet company.",
      host: lila,
      genres: ["Pop", "Country"],
      capacity: 5,
      trackId: "t9",
      queue: ["t12", "t3"],
      listeners: [maya, sana],
      messages: [
        msg(maya, "this one always gets me 🫧", 26),
        msg(sana, "perfect for journaling", 17)
      ],
      position: 62,
      createdAt: Date.now() - 8 * hour
    }),
    makeRoom({
      id: "study-with-me",
      name: "Study With Me",
      description: "Ambient focus session. Cameras off, brains on. 25/5 pomodoro inside.",
      host: sana,
      genres: ["Classical", "Jazz"],
      capacity: 50,
      trackId: "t11",
      queue: ["t5", "t7"],
      listeners: [ayaan, juniper, lila, maya],
      messages: [
        msg(ayaan, "pomodoro 2 starting now 🍅", 31),
        msg(sana, "no talking just vibes, queue at the top of the hour", 28)
      ],
      position: 151,
      createdAt: Date.now() - 4 * hour
    }),
    makeRoom({
      id: "feel-good-friday",
      name: "Feel-Good Friday",
      description: "Windows down, volume up. A playlist that refuses to be sad.",
      host: coast,
      genres: ["Pop", "Dance"],
      capacity: 100,
      trackId: "t6",
      queue: ["t1", "t12", "t4"],
      listeners: [kira, arjun, maya],
      messages: [
        msg(kira, "friday energy activated ✨", 5),
        msg(coast, "request anything upbeat, I'll queue it", 3)
      ],
      position: 33,
      createdAt: Date.now() - 6 * hour
    }),
    makeRoom({
      id: "midnight-chai",
      name: "Midnight Chai",
      description: "Jazz, disco and late-night conversations. For the night owls.",
      host: ayaan,
      genres: ["Jazz", "Disco"],
      capacity: 10,
      trackId: "t7",
      queue: ["t2", "t8"],
      listeners: [maya, lila],
      messages: [
        msg(maya, "3am and still here, no regrets", 12),
        msg(ayaan, "the only correct time for jazz", 9)
      ],
      position: 96,
      createdAt: Date.now() - 2 * hour
    })
  ];
  return Object.fromEntries(rooms.map((room) => [room.id, room]));
}

export const TESTIMONIALS = [
  {
    title: "Brought Me & My Partner Closer!",
    body: "This app helped save my relationship! We listen to music together every night now and discover new songs that remind us of our early dating days. The shared playlists feature is pure magic!",
    name: "MusicLover23",
    date: "Dec 2, 2023",
    emoji: "💜"
  },
  {
    title: "Deepened My Friendships",
    body: "My college friends and I were drifting apart after graduation, but this app brought us back together! Now we have weekly listening parties and chat about life while discovering new music. It's like having sleepovers again!",
    name: "SarahM",
    date: "Nov 28, 2023",
    emoji: "🎧"
  },
  {
    title: "Long Distance Romance Saver!",
    body: "My boyfriend lives 400 miles away, but we listen to music together on this app every single day! It feels like we're in the same room. Our relationship has never been stronger!",
    name: "Alex_Music",
    date: "Nov 20, 2023",
    emoji: "💞"
  },
  {
    title: "Helped Me Through Tough Times",
    body: "Going through a breakup was hard, but this community became my therapy. The late-night listening sessions with strangers who became friends really helped me heal. Music truly connects souls!",
    name: "TuneFinder",
    date: "Nov 25, 2023",
    emoji: "🌙"
  }
];

import { useMemo, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { HomeHeader } from "../components/Nav";
import { Aurora, Badge, Field, Modal } from "../components/ui";
import { Icon } from "../components/Icons";
import { CAPACITIES, GENRES, TRACK_MAP } from "../lib/data";
import { useStore } from "../lib/store";
import type { Room } from "../lib/types";
import { cn, timeAgo } from "../lib/utils";

type Filter = "Trending" | "New" | "Crowded" | "Active";
const FILTERS: Filter[] = ["Trending", "New", "Crowded", "Active"];
const PAGE_SIZE = 12;
const MAX_ROOMS = 50;

function sortRooms(rooms: Room[], filter: Filter) {
  const copy = [...rooms];
  switch (filter) {
    case "New":
      return copy.sort((a, b) => b.createdAt - a.createdAt);
    case "Crowded":
      return copy.sort((a, b) => b.members.length - a.members.length);
    case "Active":
      return copy.sort((a, b) => {
        if (a.isPlaying !== b.isPlaying) return a.isPlaying ? -1 : 1;
        return b.updatedAt - a.updatedAt;
      });
    default:
      return copy.sort((a, b) => {
        const score = (room: Room) =>
          room.members.length * 4 + (room.isPlaying ? 6 : 0) + room.queue.length;
        return score(b) - score(a);
      });
  }
}

function RoomCard({ room }: { room: Room }) {
  const track = room.trackId ? TRACK_MAP[room.trackId] : null;
  return (
    <article className="room-card glass">
      <div
        className="room-card__visual"
        style={{
          background: track
            ? `linear-gradient(140deg, ${track.cover.from}, ${track.cover.to})`
            : "linear-gradient(140deg, #7c5cff, #22d3ee)"
        }}
      >
        <span className="room-card__glyph" aria-hidden="true">
          {track?.cover.glyph ?? "🎧"}
        </span>
        <span className="room-card__shine" aria-hidden="true" />
        <span className={cn("live-tag live-tag--solid", !room.isPlaying && "is-paused")}>
          <span className="pulse-dot" /> {room.isPlaying ? "LIVE" : "PAUSED"}
        </span>
        <span className="room-card__count">
          <Icon name="users" size={11} />
          {room.members.length}/{room.capacity}
        </span>
        <div className="room-card__visual-foot">
          <span className="room-card__now">
            <Icon name="music" size={11} />
            {track ? `${track.title} · ${track.artist}` : "Waiting for a song"}
          </span>
        </div>
      </div>
      <div className="room-card__body">
        <div className="room-card__top">
          <span className="room-card__host">
            <Icon name="user" size={12} />
            Hosted by @{room.hostUsername}
          </span>
          <span className="room-card__time">{timeAgo(room.createdAt)}</span>
        </div>
        <h3>{room.name}</h3>
        <p>{room.description}</p>
        <div className="room-card__tags">
          {room.genres.slice(0, 3).map((genre) => (
            <span key={genre} className="tag">
              {genre}
            </span>
          ))}
        </div>
      </div>
    </article>
  );
}

export default function Home() {
  const navigate = useNavigate();
  const { roomList, createRoom, joinRoom, pushToast } = useStore();

  const [filter, setFilter] = useState<Filter>("Trending");
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [refreshing, setRefreshing] = useState(false);
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [genres, setGenres] = useState<string[]>([]);
  const [capacity, setCapacity] = useState(10);
  const [busy, setBusy] = useState(false);
  const [createError, setCreateError] = useState("");

  const sorted = useMemo(
    () => sortRooms(roomList, filter).slice(0, MAX_ROOMS),
    [roomList, filter]
  );
  const shown = sorted.slice(0, visible);

  const submitCode = (event: FormEvent) => {
    event.preventDefault();
    const entered = code.trim();
    if (!entered) {
      setCodeError("Please enter a valid room code");
      return;
    }
    const room = roomList.find(
      (entry) => entry.id.toLowerCase() === entered.toLowerCase()
    );
    if (!room) {
      setCodeError("Please enter a valid room code");
      return;
    }
    setCodeError("");
    setCode("");
    navigate(`/room/${room.id}`);
  };

  const refresh = () => {
    setRefreshing(true);
    setVisible(PAGE_SIZE);
    window.setTimeout(() => setRefreshing(false), 500);
    pushToast("Refresh rooms", "Showing the latest public rooms.", "info");
  };

  const submitRoom = (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) {
      setCreateError("Please enter a room name.");
      return;
    }
    if (description.trim().length < 4) {
      setCreateError("Please enter a proper description for the room");
      return;
    }
    setBusy(true);
    setCreateError("");
    window.setTimeout(() => {
      const result = createRoom({
        name,
        description,
        genres: genres.length ? genres : ["Popular"],
        capacity
      });
      setBusy(false);
      if (result.error || !result.room) {
        setCreateError(result.error ?? "Could not create this room.");
        return;
      }
      setCreateOpen(false);
      setName("");
      setDescription("");
      setGenres([]);
      setCapacity(10);
      navigate(`/room/${result.room.id}`);
    }, 400);
  };

  const toggleGenre = (genre: string) => {
    setGenres((current) =>
      current.includes(genre)
        ? current.filter((item) => item !== genre)
        : [...current, genre]
    );
  };

  return (
    <div className="app-frame">
      <Aurora />
      <div className="container">
        <HomeHeader />
      </div>

      <main className="container app-main">
        <section className="home-link glass">
          <div className="home-link__copy">
            <h2>Get a Link That you can share</h2>
            <p>
              Tap New Room to get a link that you can share with people you want to
              listen songs with.
            </p>
          </div>
          <div className="home-link__actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setCreateOpen(true)}
            >
              <Icon name="plus" size={16} /> New Room
            </button>
            <form className="home-join" onSubmit={submitCode} noValidate>
              <input
                type="text"
                className={cn("input", codeError && "input--error")}
                placeholder="Enter a code"
                value={code}
                onChange={(event) => {
                  setCode(event.target.value);
                  setCodeError("");
                }}
                aria-label="Enter a code"
                aria-invalid={Boolean(codeError)}
              />
              <button type="submit" className="btn btn-glass">
                Join
              </button>
            </form>
            {codeError && (
              <p className="form-error" role="alert">
                {codeError}
              </p>
            )}
          </div>
        </section>

        <section className="home-section">
          <div className="section-head">
            <div>
              <p className="eyebrow">Explore</p>
              <h2 className="section-head__title">Public rooms</h2>
            </div>
            <div className="section-head__action">
              <button
                type="button"
                className="icon-btn"
                onClick={refresh}
                aria-label="Refresh rooms"
                title="Refresh rooms"
                disabled={refreshing}
              >
                <Icon name="refresh" size={17} className={refreshing ? "is-spinning" : undefined} />
              </button>
            </div>
          </div>

          <div className="filter-row">
            <div className="filter-row__group" role="group" aria-label="Sort rooms">
              {FILTERS.map((item) => (
                <button
                  key={item}
                  type="button"
                  className={cn("filter-pill", filter === item && "is-active")}
                  aria-pressed={filter === item}
                  onClick={() => {
                    setFilter(item);
                    setVisible(PAGE_SIZE);
                  }}
                >
                  {item}
                </button>
              ))}
            </div>
            <span className="filter-row__count">
              {sorted.length} {sorted.length === 1 ? "room" : "rooms"}
            </span>
          </div>

          {shown.length ? (
            <div className="room-grid">
              {shown.map((room) => (
                <button
                  key={room.id}
                  type="button"
                  className="room-card-button"
                  onClick={() => navigate(`/room/${room.id}`)}
                  aria-label={`Open ${room.name}`}
                >
                  <RoomCard room={room} />
                </button>
              ))}
            </div>
          ) : (
            <div className="empty">
              <span className="empty__icon">
                <Icon name="radio" size={26} />
              </span>
              <h3>Could not fetch public rooms</h3>
              <p>Try refreshing in a moment.</p>
              <div className="empty__actions">
                <button type="button" className="btn btn-glass btn-sm" onClick={refresh}>
                  Refresh rooms
                </button>
              </div>
            </div>
          )}

          {visible < sorted.length && (
            <div className="load-more">
              <button
                type="button"
                className="btn btn-glass"
                onClick={() =>
                  setVisible((count) => Math.min(count + PAGE_SIZE, MAX_ROOMS))
                }
              >
                Load more rooms
              </button>
              <span>
                Showing {shown.length} of {sorted.length}
              </span>
            </div>
          )}
        </section>
      </main>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create a public room"
        subtitle="Pick a name, a few genres and how many people can join."
        size="lg"
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setCreateOpen(false)}>
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={submitRoom}
              disabled={busy}
            >
              {busy ? "Creating room." : "Start listening together"}
            </button>
          </>
        }
      >
        <form className="stack" onSubmit={submitRoom} noValidate>
          <Field label="Room name" htmlFor="room-name">
            <input
              id="room-name"
              type="text"
              className="input"
              maxLength={60}
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setCreateError("");
              }}
              placeholder="Late night jazz"
            />
          </Field>
          <Field label="Description" htmlFor="room-description">
            <textarea
              id="room-description"
              className="input textarea"
              maxLength={200}
              rows={3}
              value={description}
              onChange={(event) => {
                setDescription(event.target.value);
                setCreateError("");
              }}
              placeholder="Tell people what you're listening to..."
            />
          </Field>
          <div className="create-two">
            <div className="field">
              <span className="field__label">Capacity</span>
              <div className="choice-wrap choice-wrap--tight">
                {CAPACITIES.map((value) => (
                  <button
                    key={value}
                    type="button"
                    className={cn("choice", capacity === value && "is-active")}
                    onClick={() => setCapacity(value)}
                  >
                    {value}
                  </button>
                ))}
              </div>
            </div>
            <div className="field">
              <span className="field__label">Genres</span>
              <div className="choice-wrap">
                {GENRES.map((genre) => (
                  <button
                    key={genre}
                    type="button"
                    className={cn("choice", genres.includes(genre) && "is-active")}
                    onClick={() => toggleGenre(genre)}
                  >
                    {genre}
                  </button>
                ))}
              </div>
            </div>
          </div>
          {createError && (
            <p className="form-error" role="alert">
              {createError}
            </p>
          )}
          <div className="join-preview">
            <Badge tone="soft">
              <Icon name="users" size={11} /> {capacity} seats
            </Badge>
            <Badge tone="violet">
              {genres.length ? genres.slice(0, 3).join(" · ") : "Popular"}
            </Badge>
          </div>
        </form>
      </Modal>
    </div>
  );
}

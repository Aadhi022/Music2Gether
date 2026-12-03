import { Link } from "react-router-dom";
import { MarketingFooter, MarketingNav } from "../components/Nav";
import { Icon } from "../components/Icons";
import { Aurora, TrackArt } from "../components/ui";
import { TESTIMONIALS, TRACK_MAP } from "../lib/data";
import { useStore } from "../lib/store";
import { useScrollReveal } from "../lib/utils";

const APP_STORE = "https://apps.apple.com/in/app/groic-listen-music-togther/id6449265626";
const PLAY_STORE = "https://play.google.com/store/apps/details?id=com.pscube.groic";

const STATS = [
  { value: "1.6M+", label: "Monthly Active Users", icon: "users" as const },
  { value: "500K+", label: "Total Downloads", icon: "download" as const },
  { value: "4.6", label: "+ Overall Rating", icon: "star" as const }
];

export default function Landing() {
  useScrollReveal();
  const { account } = useStore();
  const enterLink = account ? "/home" : "/login";
  const track = TRACK_MAP.t1;

  return (
    <div className="landing">
      <Aurora />
      <MarketingNav />
      <main>
        <section className="hero">
          <div className="container hero__grid">
            <div className="hero__copy">
              <span className="hero__badge glass">
                <span className="pulse-dot" />
                YOUR NEW FAVORITE MUSIC STREAMING EXPERIENCE
              </span>
              <h1 className="hero__title">
                Listen Music
                <br />
                <em>Together</em>
              </h1>
              <p className="hero__lede">
                Create a room, share one link and hear the same song at the same second.
                A shared queue and live chat keep everyone close, wherever they are.
              </p>
              <div className="hero__cta">
                <Link to={enterLink} className="btn btn-primary btn-lg">
                  <Icon name="headphones" size={18} /> Get Started
                </Link>
                <a href="#download" className="btn btn-glass btn-lg">
                  <Icon name="download" size={16} /> Download the app
                </a>
              </div>
              <div className="hero__trust">
                <div className="avatar-stack" aria-hidden="true">
                  {["#7c5cff", "#ff5c8a", "#22d3ee", "#fbbf24"].map((color, index) => (
                    <span key={color} style={{ background: color }}>
                      {["🎧", "🎸", "🌸", "⚡"][index]}
                    </span>
                  ))}
                </div>
                <p>
                  <strong>1.6M+</strong> monthly listeners
                  <span className="hero__stars">
                    <Icon name="star" size={13} />
                    <Icon name="star" size={13} />
                    <Icon name="star" size={13} />
                    <Icon name="star" size={13} />
                    <Icon name="star" size={13} />
                  </span>
                  4.6 overall rating
                </p>
              </div>
            </div>

            <div className="hero-stage" aria-label="Preview of a live listening room">
              <div className="hero-stage__halo" aria-hidden="true" />
              <div className="hero-card hero-card--now">
                <div className="hero-card__top">
                  <span className="live-tag">
                    <span className="pulse-dot" /> LIVE ROOM
                  </span>
                  <span className="hero-card__listeners">
                    <Icon name="users" size={13} /> 7 listening
                  </span>
                </div>
                <div className="hero-now">
                  <TrackArt track={track} size={92} playing />
                  <div className="hero-now__info">
                    <span className="hero-now__kicker">Now playing</span>
                    <strong>{track.title}</strong>
                    <span>
                      {track.artist} · {track.genres.join(" / ")}
                    </span>
                    <div className="hero-now__meta">
                      <span className="mini-eq" aria-hidden="true">
                        <i />
                        <i />
                        <i />
                        <i />
                        <i />
                      </span>
                      <span>2:41 / 4:12</span>
                    </div>
                  </div>
                </div>
                <div className="hero-progress" aria-hidden="true">
                  <span style={{ width: "64%" }} />
                </div>
                <div className="hero-controls" aria-hidden="true">
                  <span className="hero-control">
                    <Icon name="skipBack" size={16} />
                  </span>
                  <span className="hero-control hero-control--play">
                    <Icon name="pause" size={18} />
                  </span>
                  <span className="hero-control">
                    <Icon name="skipForward" size={16} />
                  </span>
                  <span className="hero-control hero-control--end">
                    <Icon name="heart" size={15} />
                  </span>
                </div>
              </div>

              <div className="hero-card hero-card--invite">
                <span className="hero-card__invite-icon">
                  <Icon name="send" size={15} />
                </span>
                <div>
                  <strong>Maya invited you</strong>
                  <span>Late Night Jazz · 3 friends inside</span>
                </div>
                <span className="hero-card__join">Join</span>
              </div>
            </div>
          </div>
        </section>

        <section className="stats-band">
          <div className="container stats-band__grid">
            {STATS.map((stat) => (
              <div className="stat" key={stat.label}>
                <span className="stat__icon">
                  <Icon name={stat.icon} size={18} />
                </span>
                <strong>{stat.value}</strong>
                <span>{stat.label}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="section" id="about">
          <div className="container">
            <div className="section-head" data-reveal>
              <div>
                <p className="eyebrow">About us</p>
                <h2 className="section-head__title">Why Listen Alone?</h2>
                <p className="section-head__sub">
                  Music is better when it is shared. Groic turns listening into something
                  you do together, even when you are miles apart.
                </p>
              </div>
              <div className="section-head__action">
                <a href="#reviews" className="btn btn-glass">
                  View Reviews
                </a>
              </div>
            </div>
          </div>
        </section>

        <section className="section" id="reviews">
          <div className="container">
            <div className="section-head">
              <div>
                <p className="eyebrow">Reviews</p>
                <h2 className="section-head__title">Loved by listeners</h2>
              </div>
            </div>
            <div className="story-grid">
              {TESTIMONIALS.map((review, index) => (
                <article
                  className="story-card glass"
                  key={review.title}
                  data-reveal
                  style={{ transitionDelay: `${index * 70}ms` }}
                >
                  <span className="hero__stars" aria-label="5 out of 5 stars">
                    <Icon name="star" size={13} />
                    <Icon name="star" size={13} />
                    <Icon name="star" size={13} />
                    <Icon name="star" size={13} />
                    <Icon name="star" size={13} />
                  </span>
                  <h3>{review.title}</h3>
                  <p>{review.body}</p>
                  <div className="story-card__author">
                    <span className="story-card__emoji" aria-hidden="true">
                      {review.emoji}
                    </span>
                    <div>
                      <strong>{review.name}</strong>
                      <span>{review.date}</span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="section" id="download">
          <div className="container">
            <div className="final-cta glass" data-reveal>
              <span className="final-cta__glow" aria-hidden="true" />
              <h2>Join Our Music Community</h2>
              <p>
                The mobile app is available now. Download Groic and start a room with the
                people you want to listen with.
              </p>
              <div className="final-cta__actions">
                <a
                  className="btn btn-primary btn-lg"
                  href={PLAY_STORE}
                  target="_blank"
                  rel="noreferrer noopener"
                >
                  <Icon name="google" size={17} /> Get it on Google Play
                </a>
                <a
                  className="btn btn-glass btn-lg"
                  href={APP_STORE}
                  target="_blank"
                  rel="noreferrer noopener"
                >
                  <Icon name="download" size={17} /> Download on the App Store
                </a>
              </div>
              <div className="final-cta__foot">
                <span>The mobile app is available now</span>
                <span>iOS and Android</span>
              </div>
            </div>
          </div>
        </section>
      </main>
      <MarketingFooter />
    </div>
  );
}

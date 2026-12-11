import { Link } from "react-router-dom";
import { MarketingFooter, MarketingNav } from "../components/Nav";
import { Icon } from "../components/Icons";
import { Aurora } from "../components/ui";

type LegalPage = "privacy" | "terms" | "use";

const CONTENT: Record<
  LegalPage,
  {
    kicker: string;
    title: string;
    intro: string;
    sections: Array<{ h: string; p: string }>;
  }
> = {
  privacy: {
    kicker: "Privacy policy",
    title: "Your music is yours. Your data should be too.",
    intro:
      "Music2Gether is built for listening together. This policy explains what the app stores, where it lives, and what never leaves your browser.",
    sections: [
      {
        h: "What we store",
        p: "Your display name, username, email, avatar emoji, likes, playlists and room memberships are stored in your browser's localStorage and sessionStorage. Rooms, messages and queues are stored the same way. There is no server database in this build."
      },
      {
        h: "What we do not collect",
        p: "There are no analytics scripts, advertising pixels, fingerprinting libraries or third-party cookies. We do not sell or share personal data, because we never receive it. Audio streams are requested directly from the public demo host, which will see your IP address as any media request would."
      },
      {
        h: "How sync works",
        p: "Live rooms use the browser's BroadcastChannel API and localStorage to keep open tabs in step. That communication never leaves your machine and is not readable by other websites."
      },
      {
        h: "Cookies and storage",
        p: "No cookies are required. Local storage holds the account, room state and liked songs. You can clear all of it by clearing site data in your browser."
      },
      {
        h: "Your choices",
        p: "You can sign out at any time. Signing out removes the local account session; hosted rooms remain available to others until the host leaves."
      },
      {
        h: "Contact",
        p: "Questions about this build or its data handling can be sent to hello@music2gether.app. This is a demo policy, not legal advice, and no production service is being operated."
      }
    ]
  },
  terms: {
    kicker: "Terms & conditions",
    title: "A friendly agreement for a shared listening room.",
    intro:
      "By using Music2Gether you agree to use it kindly, understand that it is a local prototype, and accept that rooms exist only in your browser. Here's the fuller version.",
    sections: [
      {
        h: "The service",
        p: "Music2Gether is a shared listening experience. This build is provided as-is, without uptime guarantees, and may change or reset without notice. Rooms and accounts are local to your browser."
      },
      {
        h: "Your account",
        p: "You are responsible for the name and username you choose, and for keeping your local password private. Do not impersonate another person or use the app to harass anyone."
      },
      {
        h: "Music and content",
        p: "Demo audio is streamed from SoundHelix. Song titles, artists and cover art used in the demo are illustrative. You may not use the app to redistribute copyrighted music you do not have rights to."
      },
      {
        h: "Acceptable use",
        p: "Do not attempt to break, overload or exploit the app, inject malicious content into chat, or use rooms to share illegal material."
      },
      {
        h: "No warranty",
        p: "The app is provided without warranties of any kind. Playback may depend on your network and browser autoplay rules. We are not liable for lost local data or missed songs."
      },
      {
        h: "Changes",
        p: "These terms may be updated as the experience evolves. The date below reflects the current version."
      }
    ]
  },
  use: {
    kicker: "Terms of use",
    title: "How to be a good person in a shared room.",
    intro:
      "Shared listening works best when everyone gets a turn. These are the practical house rules for using Music2Gether's rooms, queue and chat.",
    sections: [
      {
        h: "Respect the room",
        p: "Every room has a host and a mood. Match the vibe, don't spam the queue, and don't flood chat with repeated messages. If admin control is enabled, only admins can control playback."
      },
      {
        h: "Queue fairly",
        p: "Adding songs is a shared privilege. Use “play next” sparingly, avoid adding the same track repeatedly, and leave room for other people's picks."
      },
      {
        h: "Keep chat kind",
        p: "No harassment, hate speech, threats, doxxing or sexual content involving minors. No spam links or attempts to scam other listeners."
      },
      {
        h: "Privacy of others",
        p: "Do not share another person's private information, screenshots of private rooms, or invite links without consent."
      },
      {
        h: "Content and copyright",
        p: "Only add music you have the right to play in your jurisdiction. Do not upload or link to pirated content. The demo catalogue is provided for demonstration."
      },
      {
        h: "Consequences",
        p: "In a production version, accounts that repeatedly break these rules could lose access. In this build, you can sign out and start again at any time."
      }
    ]
  }
};

export default function Legal({ page }: { page: LegalPage }) {
  const content = CONTENT[page];
  return (
    <div className="legal-page">
      <Aurora />
      <MarketingNav />
      <main className="container legal">
        <nav className="legal__breadcrumb" aria-label="Breadcrumb">
          <Link to="/">Home</Link>
          <Icon name="chevronRight" size={13} />
          <span>{content.kicker}</span>
        </nav>
        <header className="legal__head">
          <span className="legal__kicker">{content.kicker}</span>
          <h1>{content.title}</h1>
          <p>{content.intro}</p>
          <span className="legal__updated">
            <Icon name="calendar" size={14} /> Last updated 2 December 2026 · Demo build
          </span>
        </header>
        <article className="legal__body glass">
          {content.sections.map((section, index) => (
            <section key={section.h}>
              <span className="legal__num">{String(index + 1).padStart(2, "0")}</span>
              <div>
                <h2>{section.h}</h2>
                <p>{section.p}</p>
              </div>
            </section>
          ))}
          <div className="legal__note">
            <Icon name="shield" size={18} />
            <p>
              This document is part of a demo experience and does not constitute legal advice or a
              binding agreement for a production service.
            </p>
          </div>
        </article>
        <div className="legal__more">
          <Link to="/privacy-policy" className={page === "privacy" ? "is-active" : ""}>
            Privacy policy
          </Link>
          <Link to="/terms-conditions" className={page === "terms" ? "is-active" : ""}>
            Terms &amp; conditions
          </Link>
          <Link to="/terms-of-use" className={page === "use" ? "is-active" : ""}>
            Terms of use
          </Link>
        </div>
      </main>
      <MarketingFooter />
    </div>
  );
}

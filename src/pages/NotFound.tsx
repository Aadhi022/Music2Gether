import { Link } from "react-router-dom";
import { Icon } from "../components/Icons";
import { Aurora, Logo } from "../components/ui";
import { useStore } from "../lib/store";

export default function NotFound() {
  const { account } = useStore();
  return (
    <div className="notfound">
      <Aurora />
      <header className="notfound__top container">
        <Logo to="/" />
      </header>
      <main className="notfound__main container">
        <span className="notfound__code">4·0·4</span>
        <h1>
          This track skipped <span className="grad-text">to the next one.</span>
        </h1>
        <p>
          The page you were looking for isn't here. Maybe the invite expired, the room closed, or
          someone typed the link with their elbows.
        </p>
        <div className="notfound__actions">
          <Link to={account ? "/home" : "/"} className="btn btn-primary btn-lg">
            <Icon name="home" size={17} /> {account ? "Back to home" : "Back to the start"}
          </Link>
        </div>
        <div className="notfound__art" aria-hidden="true">
          <span className="notfound__disc">
            <Icon name="disc" size={48} />
          </span>
          <span className="notfound__needle" />
          <span className="notfound__eq">
            {Array.from({ length: 9 }).map((_, index) => (
              <i key={index} style={{ animationDelay: `${index * 0.11}s` }} />
            ))}
          </span>
        </div>
      </main>
      <footer className="notfound__foot container">
        <Link to="/privacy-policy">Privacy Policy</Link>
        <Link to="/terms-conditions">Terms &amp; Conditions</Link>
      </footer>
    </div>
  );
}

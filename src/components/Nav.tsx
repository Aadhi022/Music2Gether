import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useStore } from "../lib/store";
import { useOnClickOutside } from "../lib/utils";
import { Icon } from "./Icons";
import { Logo } from "./ui";

function greetingLabel(date = new Date()) {
  const hour = date.getHours();
  if (hour < 12) return "Good Morning";
  if (hour < 17) return "Good Afternoon";
  return "Good Evening";
}

export function HomeHeader() {
  const { signOut } = useStore();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  useOnClickOutside(menuRef, () => setOpen(false));

  return (
    <header className="home-top">
      <div className="container home-top__inner">
        <div className="home-top__left">
          <Logo to="/home" size="sm" />
          <span className="home-top__divider" aria-hidden="true" />
          <h1 className="home-top__greeting">{greetingLabel()}</h1>
        </div>
        <div className="home-top__menu" ref={menuRef}>
          <button
            type="button"
            className="icon-btn home-top__cog"
            aria-label="Menu"
            aria-haspopup="menu"
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
          >
            <Icon name="settings" size={20} />
          </button>
          {open && (
            <div className="home-top__dropdown glass" role="menu">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  signOut();
                  navigate("/");
                }}
              >
                <Icon name="logout" size={16} />
                Log Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export function MarketingNav() {
  const { account } = useStore();
  const [open, setOpen] = useState(false);
  const links = [
    { href: "#about", label: "About us" },
    { href: "#reviews", label: "Reviews" },
    { href: "#download", label: "Download" }
  ];
  return (
    <header className="mnav">
      <div className="container mnav__inner">
        <Logo to="/" size="md" />
        <nav className="mnav__links" aria-label="Sections">
          {links.map((link) => (
            <a key={link.href} href={link.href}>
              {link.label}
            </a>
          ))}
          <Link to={account ? "/home" : "/login"} className="btn btn-primary btn-sm mnav__cta">
            Try Music2Gether Now
          </Link>
        </nav>
        <button
          type="button"
          className="icon-btn mnav__burger"
          onClick={() => setOpen((value) => !value)}
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
        >
          <Icon name={open ? "close" : "menu"} size={20} />
        </button>
      </div>
      {open && (
        <div className="mnav__sheet glass">
          {links.map((link) => (
            <a key={link.href} href={link.href} onClick={() => setOpen(false)}>
              {link.label}
              <Icon name="arrowUpRight" size={15} />
            </a>
          ))}
          <Link to={account ? "/home" : "/login"} onClick={() => setOpen(false)}>
            Try Music2Gether Now
            <Icon name="arrowRight" size={15} />
          </Link>
        </div>
      )}
    </header>
  );
}

export function MarketingFooter() {
  return (
    <footer className="mfooter">
      <div className="container mfooter__bottom">
        <p>&copy; {new Date().getFullYear()} Whybex. All rights reserved.</p>
        <div className="mfooter__legal">
          <Link to="/privacy-policy">Privacy Policy</Link>
          <Link to="/terms-conditions">Terms &amp; Conditions</Link>
          <Link to="/terms-of-use">Terms of Use</Link>
          <a href="#about">About</a>
          <a href="#reviews">Reviews</a>
        </div>
      </div>
    </footer>
  );
}

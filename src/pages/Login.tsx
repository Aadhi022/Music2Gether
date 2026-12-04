import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Field, Logo } from "../components/ui";
import { Icon } from "../components/Icons";
import { useStore } from "../lib/store";
import { cn } from "../lib/utils";

type Mode = "choice" | "signin" | "signup";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function Login() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { account, signIn, signUp, googleSignIn } = useStore();
  const roomCode = params.get("room") ?? "";
  const destination = roomCode ? `/room/${encodeURIComponent(roomCode)}` : "/home";

  const [mode, setMode] = useState<Mode>("choice");
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (account) navigate(destination, { replace: true });
  }, [account, destination, navigate]);

  const reset = (next: Mode) => {
    setMode(next);
    setStep(1);
    setError("");
    setPassword("");
  };

  const continueSignup = (event: FormEvent) => {
    event.preventDefault();
    if (!EMAIL_RE.test(email.trim())) {
      setError("Please enter a valid email.");
      return;
    }
    if (password.length < 6) {
      setError("Please enter a valid password.");
      return;
    }
    setError("");
    setStep(2);
  };

  const finishSignup = async (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) {
      setError("Please enter your name.");
      return;
    }
    if (!/^[a-z0-9_]{4,20}$/.test(username.trim().toLowerCase())) {
      setError("Username must be 4-20 characters using letters, numbers, and underscores.");
      return;
    }
    setBusy(true);
    setError("");
    const result = await signUp({ name, username, email, password });
    setBusy(false);
    if (!result.ok) {
      setError(result.error ?? "Could not create your account.");
      return;
    }
    navigate(destination, { replace: true });
  };

  const submitSignin = async (event: FormEvent) => {
    event.preventDefault();
    if (!EMAIL_RE.test(email.trim())) {
      setError("Please enter a valid email.");
      return;
    }
    if (password.length < 6) {
      setError("Please enter a valid password.");
      return;
    }
    setBusy(true);
    setError("");
    const result = await signIn(email, password);
    setBusy(false);
    if (!result.ok) {
      setError(result.error ?? "Invalid email or password");
      return;
    }
    navigate(destination, { replace: true });
  };

  const continueGoogle = async () => {
    setBusy(true);
    setError("");
    const result = await googleSignIn(destination);
    setBusy(false);
    if (!result.ok) {
      setError(result.error ?? "Could not continue with Google.");
    }
  };

  return (
    <div className="auth">
      <span className="auth__orb auth__orb--1" aria-hidden="true" />
      <span className="auth__orb auth__orb--2" aria-hidden="true" />
      <header className="auth__top container">
        <Logo to="/" size="md" />
        <Link to="/" className="auth__back">
          <Icon name="arrowLeft" size={15} /> Back
        </Link>
      </header>

      <main className="auth__main auth__main--solo container">
        <section className="auth__panel glass">
          <div className="auth__tabs" role="tablist" aria-label="Sign in or create an account">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "signin"}
              className={cn("auth__tab", mode === "signin" && "is-active")}
              onClick={() => reset("signin")}
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "signup"}
              className={cn("auth__tab", mode === "signup" && "is-active")}
              onClick={() => reset("signup")}
            >
              Sign up
            </button>
            <span
              className={cn("auth__tab-slider", mode === "signup" && "is-right")}
              aria-hidden="true"
            />
          </div>

          {roomCode && (
            <div className="auth__room-banner">
              <span className="auth__room-icon">
                <Icon name="link" size={16} />
              </span>
              <p>
                Sign in to join room <strong>{roomCode}</strong>
              </p>
            </div>
          )}

          {mode === "choice" && (
            <div className="auth__form">
              <div className="auth__form-head">
                <h1>Listen together</h1>
                <p>Sign up for free and share a room with the people you love.</p>
              </div>
              <button type="button" className="btn btn-primary btn-lg btn-block" onClick={() => reset("signup")}>
                Sign up for free
              </button>
              <div className="auth__or">or</div>
              <button type="button" className="btn btn-glass btn-block" onClick={continueGoogle}>
                <Icon name="google" size={16} /> Continue with Google
              </button>
              <button type="button" className="btn btn-ghost btn-block" onClick={() => reset("signin")}>
                Sign in
              </button>
              <p className="auth__fine">
                By continuing you agree to our{" "}
                <Link to="/terms-conditions" className="text-link">
                  Terms &amp; Conditions
                </Link>{" "}
                and{" "}
                <Link to="/privacy-policy" className="text-link">
                  Privacy Policy
                </Link>
                .
              </p>
            </div>
          )}

          {mode === "signup" && step === 1 && (
            <form className="auth__form" onSubmit={continueSignup} noValidate>
              <div className="auth__steps" aria-label="Step 1 of 2">
                <span className="auth__step-dot is-active" />
                <span className="auth__step-line" />
                <span className="auth__step-dot" />
              </div>
              <div className="auth__form-head">
                <h1>Create your account</h1>
                <p>Start with an email and a password.</p>
              </div>
              <Field label="Email" htmlFor="signup-email" hint="You'll need to confirm this later.">
                <input
                  id="signup-email"
                  type="email"
                  className="input"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    setError("");
                  }}
                />
              </Field>
              <Field label="Password" htmlFor="signup-password">
                <input
                  id="signup-password"
                  type="password"
                  className="input"
                  autoComplete="new-password"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    setError("");
                  }}
                />
              </Field>
              {error && (
                <p className="form-error" role="alert">
                  {error}
                </p>
              )}
              <button type="submit" className="btn btn-primary btn-lg btn-block">
                Continue
              </button>
              <button type="button" className="btn btn-ghost btn-block" onClick={() => reset("choice")}>
                Back
              </button>
            </form>
          )}

          {mode === "signup" && step === 2 && (
            <form className="auth__form" onSubmit={finishSignup} noValidate>
              <div className="auth__steps" aria-label="Step 2 of 2">
                <span className="auth__step-dot is-done" />
                <span className="auth__step-line is-done" />
                <span className="auth__step-dot is-active" />
              </div>
              <div className="auth__form-head">
                <h1>Almost there</h1>
                <p>Choose how you show up in rooms.</p>
              </div>
              <Field label="Full Name" htmlFor="signup-name">
                <input
                  id="signup-name"
                  type="text"
                  className="input"
                  autoComplete="name"
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value);
                    setError("");
                  }}
                />
              </Field>
              <Field
                label="Username"
                htmlFor="signup-username"
                hint="Username: 4-20 characters (a-z, 0-9, _)."
              >
                <div className="input-icon">
                  <span className="input-icon__prefix">@</span>
                  <input
                    id="signup-username"
                    type="text"
                    className="input"
                    autoComplete="username"
                    value={username}
                    onChange={(event) => {
                      setUsername(event.target.value.toLowerCase());
                      setError("");
                    }}
                  />
                </div>
              </Field>
              {error && (
                <p className="form-error" role="alert">
                  {error}
                </p>
              )}
              <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={busy}>
                {busy ? "Signing up..." : "Sign up"}
              </button>
              <button type="button" className="btn btn-ghost btn-block" onClick={() => setStep(1)}>
                Back
              </button>
            </form>
          )}

          {mode === "signin" && (
            <form className="auth__form" onSubmit={submitSignin} noValidate>
              <div className="auth__form-head">
                <h1>Welcome back</h1>
                <p>Sign in to get back to your rooms.</p>
              </div>
              <Field label="Email" htmlFor="signin-email">
                <input
                  id="signin-email"
                  type="email"
                  className="input"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    setError("");
                  }}
                />
              </Field>
              <Field label="Password" htmlFor="signin-password">
                <input
                  id="signin-password"
                  type="password"
                  className="input"
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    setError("");
                  }}
                />
              </Field>
              {error && (
                <p className="form-error" role="alert">
                  {error}
                </p>
              )}
              <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={busy}>
                {busy ? "Continuing..." : "Continue"}
              </button>
              <div className="auth__or">or</div>
              <button type="button" className="btn btn-glass btn-block" onClick={continueGoogle}>
                <Icon name="google" size={16} /> Continue with Google
              </button>
              <p className="auth__fine">
                New here?{" "}
                <button type="button" className="text-link" onClick={() => reset("signup")}>
                  Sign up for free
                </button>
              </p>
            </form>
          )}
        </section>
      </main>
    </div>
  );
}

import { useEffect, type ReactNode } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { useStore } from "./lib/store";
import { ToastStack } from "./components/ui";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Home from "./pages/Home";
import Room from "./pages/Room";
import Legal from "./pages/Legal";
import NotFound from "./pages/NotFound";

function RequireAuth({ children }: { children: ReactNode }) {
  const { account, authLoading } = useStore();
  const location = useLocation();
  if (authLoading) return null;
  if (!account) {
    if (location.pathname.startsWith("/room/")) {
      const roomId = location.pathname.slice("/room/".length);
      return <Navigate to={`/login?room=${encodeURIComponent(roomId)}`} replace />;
    }
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

const TITLES: Record<string, string> = {
  "/": "Music2Gether - Listen Music Together",
  "/home": "Home - Music2Gether",
  "/login": "Login - Music2Gether",
  "/privacy-policy": "Privacy Policy - Music2Gether",
  "/terms-conditions": "Terms & Conditions - Music2Gether",
  "/terms-of-use": "Terms of Use - Music2Gether"
};

function RouteEffects() {
  const location = useLocation();
  useEffect(() => {
    if (location.hash) {
      const node = document.getElementById(location.hash.slice(1));
      if (node) {
        node.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [location.pathname, location.hash]);

  useEffect(() => {
    document.title =
      TITLES[location.pathname] ??
      (location.pathname.startsWith("/room/") ? "Room - Music2Gether" : "Music2Gether");
  }, [location.pathname]);

  return null;
}

export default function App() {
  return (
    <>
      <RouteEffects />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route
          path="/home"
          element={
            <RequireAuth>
              <Home />
            </RequireAuth>
          }
        />
        <Route
          path="/room/:roomId"
          element={
            <RequireAuth>
              <Room />
            </RequireAuth>
          }
        />
        <Route path="/room" element={<Navigate to="/home" replace />} />
        <Route path="/privacy-policy" element={<Legal page="privacy" />} />
        <Route path="/terms-conditions" element={<Legal page="terms" />} />
        <Route path="/terms-of-use" element={<Legal page="use" />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      <ToastStack />
    </>
  );
}

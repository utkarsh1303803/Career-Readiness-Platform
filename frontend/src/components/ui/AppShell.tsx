import { useEffect, useRef, useState, type ReactNode } from "react";
import { CommandPalette } from "./CommandPalette";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Compass,
  Sun,
  Moon,
  Search,
  Bell,
  ChevronRight,
  LogOut,
  X,
  ChevronDown,
} from "lucide-react";
import { logout, type User } from "../../api/client";
import Navigation, { useDestinations } from "../../Navigation";
import { Insights, Updates, useInsights } from "./Insights";
import "./shell.css";

type Theme = { dark: boolean; onTheme: () => void };
function ThemeButton({ dark, onTheme }: Theme) {
  return (
    <button
      className="pw-icon"
      title={dark ? "Light theme" : "Dark theme"}
      aria-label="Toggle theme"
      aria-pressed={dark}
      onClick={onTheme}
    >
      {dark ? <Sun /> : <Moon />}
    </button>
  );
}
function Footer() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [privacy, setPrivacy] = useState(false);
  function show(value: boolean) {
    setPrivacy(value);
    dialog.current?.showModal();
  }
  return (
    <footer className="pw-footer">
      <span>Pathwise &middot; v0.1.0</span>
      <button onClick={() => show(false)}>Help</button>
      <button onClick={() => show(true)}>Privacy</button>
      <dialog
        className="pw-dialog"
        ref={dialog}
        aria-label={privacy ? "Privacy" : "Help"}
      >
        <button
          className="pw-icon"
          aria-label="Close"
          onClick={() => dialog.current?.close()}
        >
          <X />
        </button>
        <h2>{privacy ? "Privacy" : "Using Pathwise"}</h2>
        <p>
          {privacy
            ? "Your theme is saved on this device. When applying, check the sharing confirmation before sending your projects, skill evidence or resume. Sign out on shared devices."
            : "Sign in to open your workspace. Press Ctrl + K or choose Search to find a page. Press Escape to close a menu. On mobile, use Menu for all workspace links."}
        </p>
      </dialog>
    </footer>
  );
}
function Workspace({
  user,
  children,
  ...theme
}: Theme & { user: User; children: ReactNode }) {
  const [compact, collapse] = useState(false);
  const [menu, setMenu] = useState<"account" | "alerts" | null>(null);
  const navigate = useNavigate();
  const [visible, showPalette] = useState(false);
  const [browse, setBrowse] = useState(false);

  const tools = useRef<HTMLDivElement>(null);
  const account = useRef<HTMLButtonElement>(null);
  const bell = useRef<HTMLButtonElement>(null);
  const location = useLocation();
  const { links, current } = useDestinations(user);
  const data = useInsights(user);
  const previousPath = useRef(location.pathname);
  useEffect(() => {
    document.title = current.label + " | Pathwise";
    if (previousPath.current !== location.pathname && !location.hash) {
      document.getElementById("pw-content")?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
    previousPath.current = location.pathname;
  }, [current.label, location.pathname, location.hash]);
  function palette(all = false) {
    setBrowse(all);
    setMenu(null);
    showPalette(true);
  }
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if (
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === "k" &&
        !document.querySelector("dialog[open]")
      ) {
        e.preventDefault();
        palette();
      }
      if (e.key === "Escape" && menu) {
        setMenu(null);
        (menu === "account" ? account : bell).current?.focus();
      }
    }
    function outside(e: Event) {
      if (!tools.current?.contains(e.target as Node)) setMenu(null);
    }
    document.addEventListener("keydown", keys);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      document.removeEventListener("keydown", keys);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, [menu]);
  useEffect(() => {
    setMenu(null);
    showPalette(false);
  }, [location.key]);
  const alerts = () => setMenu((v) => (v === "alerts" ? null : "alerts"));
  return (
    <div
      className={"pw-shell" + (compact ? " compact" : "")}
      data-role={user.role}
    >
      <a className="pw-skip" href="#pw-content">
        Skip to content
      </a>
      <Navigation
        user={user}
        compact={compact}
        toggle={() => collapse(!compact)}
        progress={data.progress}
        palette={() => palette()}
        browse={() => palette(true)}
        alerts={alerts}
      />
      <div className="pw-column">
        <header className="pw-top">
          <div className="pw-crumb">
            <Link to={links[0].to}>
              <Compass />
              <span>{user.role.toLowerCase()}</span>
            </Link>
            <ChevronRight size={15} />
            <b>{current.label}</b>
          </div>
          <button
            className="pw-search"
            aria-label="Search workspace"
            onClick={() => palette()}
          >
            <Search size={18} />
            <span>Search workspace</span>
            <kbd>Ctrl K</kbd>
          </button>
          <div ref={tools} className="pw-tools">
            <button
              ref={bell}
              className="pw-icon"
              aria-label="Notifications"
              aria-expanded={menu === "alerts"}
              onClick={alerts}
            >
              <Bell />
            </button>
            <ThemeButton {...theme} />
            <button
              ref={account}
              className="pw-avatar"
              aria-label="Account menu"
              aria-expanded={menu === "account"}
              onClick={() => setMenu(menu === "account" ? null : "account")}
            >
              <span>
                {user.name
                  .trim()
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((n) => n[0])
                  .join("")
                  .toUpperCase()}
              </span>
              <ChevronDown size={15} />
            </button>
            {menu && (
              <div
                className="pw-pop"
                role="region"
                aria-label={
                  menu === "account" ? "Your account" : "Notifications"
                }
              >
                {menu === "account" ? (
                  <>
                    <strong>{user.name}</strong>
                    <p>{user.email}</p>
                    <small>{user.role}</small>
                    <button onClick={logout}>
                      <LogOut size={18} />
                      Sign out
                    </button>
                  </>
                ) : (
                  <Updates data={data} />
                )}
              </div>
            )}
          </div>
        </header>
        <div className="pw-body">
          <div className="pw-content" id="pw-content" tabIndex={-1}>
            {children}
          </div>
          <Insights data={data} />
        </div>
        <Footer />
      </div>
      {visible && (
        <CommandPalette
          browse={browse}
          onClose={() => showPalette(false)}
          entries={links.map((l) => ({
            ...l,
            keywords: l.to,
            action: () => navigate(l.to),
          }))}
        />
      )}
    </div>
  );
}
export default function AppShell({
  user,
  children,
  ...theme
}: Theme & { user: User | null; children: ReactNode }) {
  const { pathname } = useLocation();
  useEffect(() => {
    if (!user)
      document.title =
        ({
          "/login": "Sign in",
          "/register": "Create account",
          "/design-system": "Design system",
        }[pathname] || "Career readiness") + " | Pathwise";
  }, [user, pathname]);
  return user ? (
    <Workspace key={user.id} user={user} {...theme}>
      {children}
    </Workspace>
  ) : (
    <div className="pw-guest">
      <header>
        <nav>
          <Link className="brand" to="/">
            <Compass />
            Pathwise
          </Link>
          <ThemeButton {...theme} />
          <Link className="outlineBtn" to="/login">
            Sign in
          </Link>
        </nav>
      </header>
      {children}
      <Footer />
    </div>
  );
}

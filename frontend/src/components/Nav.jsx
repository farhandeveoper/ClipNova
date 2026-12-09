import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import "./Nav.css";

const homeLinks = [
  ["Features", "/#features"],
  ["How it works", "/#how"],
  ["Pricing", "/#pricing"],
  ["FAQ", "/#faq"],
];

const navPanels = {
  Features: [
    { icon: "✦", title: "AI moment finder", text: "Find the strongest moments in long videos.", href: "/#features" },
    { icon: "▤", title: "Animated captions", text: "Readable captions timed to every word.", href: "/#features" },
    { icon: "▯", title: "Shorts-ready export", text: "Vertical clips ready to preview and download.", href: "/#features" },
  ],
  "How it works": [
    { icon: "1", title: "Add your video", text: "Paste a YouTube link or upload a video.", href: "/#how" },
    { icon: "2", title: "Let AI find moments", text: "ClipNova transcribes and ranks highlights.", href: "/#how" },
    { icon: "3", title: "Preview and download", text: "Review your clips and export them.", href: "/#how" },
  ],
};

export default function Nav({ user, activeCount = 0, onOpenAuth, onSignOut }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activePanel, setActivePanel] = useState(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);
  const location = useLocation();
  const isHome = location.pathname === "/";

  const closeMobile = () => setMobileOpen(false);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClick(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  return (
    <header className="sticky top-0 z-30 bg-bg/85 backdrop-blur-md border-b border-line">
      <div className="max-w-[1140px] mx-auto px-6 flex items-center justify-between h-[68px]">

        {/* Logo */}
        <Link
          to="/"
          onClick={closeMobile}
          className="flex items-center gap-2.5 font-display font-extrabold text-xl tracking-tight text-white"
        >
          <span className="grid place-items-center w-8 h-8 rounded-lg bg-surface border border-line-strong">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M8 6.5v11l9-5.5-9-5.5Z" fill="#22d36b" stroke="#22d36b" strokeWidth="1.5" strokeLinejoin="round" />
            </svg>
          </span>
          <span>Clip<span className="text-accent">Nova</span></span>
        </Link>

        {/* Desktop nav links */}
        <nav className="hidden md:flex items-center gap-1 text-sm">
          {isHome ? (
            homeLinks.map(([label, href]) => {
              const panel = navPanels[label];
              return (
                <div
                  key={href}
                  className={`nav-item ${panel ? "nav-item-has-panel" : ""}`}
                  onMouseEnter={() => panel && setActivePanel(label)}
                  onMouseLeave={() => panel && setActivePanel(null)}
                  onFocus={() => panel && setActivePanel(label)}
                  onBlur={(event) => {
                    if (!event.currentTarget.contains(event.relatedTarget)) setActivePanel(null);
                  }}
                >
                  <a
                    href={href}
                    aria-haspopup={panel ? "true" : undefined}
                    aria-expanded={panel ? activePanel === label : undefined}
                    className="relative text-muted hover:text-white px-3.5 py-2 rounded-lg transition-colors group nav-trigger"
                  >
                    <span
                      className="absolute inset-0 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                      style={{
                        background: "linear-gradient(135deg, rgba(34,211,107,0.13) 0%, rgba(255,255,255,0.06) 100%)",
                        border: "1px solid rgba(34,211,107,0.25)",
                      }}
                    />
                    <span className="relative">{label}</span>
                    {panel && <span className={`nav-chevron ${activePanel === label ? "is-open" : ""}`} aria-hidden="true">⌄</span>}
                  </a>
                  {panel && activePanel === label && (
                    <div className="nav-panel-wrap">
                      <div className="nav-panel" role="region" aria-label={`${label} menu`}>
                        <p className="nav-panel-eyebrow">{label === "Features" ? "MADE FOR SHORT FORM" : "THREE SIMPLE STEPS"}</p>
                        {panel.map((item) => (
                          <a className="nav-panel-link" href={item.href} key={item.title}>
                            <span className="nav-panel-icon" aria-hidden="true">{item.icon}</span>
                            <span><strong>{item.title}</strong><small>{item.text}</small></span>
                            <span className="nav-panel-arrow" aria-hidden="true">↗</span>
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          ) : (
            <Link
              to="/"
              className="text-muted hover:text-white hover:bg-white/8 px-3.5 py-2 rounded-lg transition-colors"
            >
              Create clips
            </Link>
          )}
        </nav>

        {/* Desktop right side */}
        <div className="hidden md:flex items-center gap-3">
          {user ? (
            <div className="relative" ref={dropdownRef}>
              {/* Profile avatar button */}
              <button
                onClick={() => setDropdownOpen((p) => !p)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-line hover:border-line-strong bg-surface hover:bg-line transition-colors"
              >
                {/* Profile SVG */}
                <span className="grid place-items-center w-7 h-7 rounded-full bg-accent/20 border border-accent/40">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#22d36b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="12" cy="8" r="4" />
                    <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
                  </svg>
                </span>
                <span className="text-sm font-medium text-white max-w-[100px] truncate">{user.name}</span>
                {/* Chevron */}
                <svg
                  width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                  strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
                  className={`text-muted transition-transform duration-200 ${dropdownOpen ? "rotate-180" : ""}`}
                >
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </button>

              {/* Dropdown */}
              {dropdownOpen && (
                <div
                  className="absolute right-0 mt-2 w-52 rounded-2xl shadow-2xl overflow-hidden"
                  style={{
                    background: "linear-gradient(135deg, rgba(34,211,107,0.13) 0%, rgba(255,255,255,0.07) 100%)",
                    border: "1.5px solid rgba(34,211,107,0.35)",
                    backdropFilter: "blur(18px)",
                    WebkitBackdropFilter: "blur(18px)",
                  }}
                >
                  {/* User info */}
                  <div className="px-4 py-3 border-b" style={{ borderColor: "rgba(34,211,107,0.2)" }}>
                    <p className="text-xs text-muted truncate">{user.email}</p>
                  </div>

                  {/* My projects — hidden on dashboard page */}
                  {location.pathname !== "/dashboard" && (
                    <Link
                      to="/dashboard"
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-3 px-4 py-3 text-sm text-white hover:bg-white/10 transition-colors"
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#22d36b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="3" y="3" width="7" height="7" rx="1" />
                        <rect x="14" y="3" width="7" height="7" rx="1" />
                        <rect x="3" y="14" width="7" height="7" rx="1" />
                        <rect x="14" y="14" width="7" height="7" rx="1" />
                      </svg>
                      <span>My projects</span>
                      {activeCount > 0 && (
                        <span className="ml-auto inline-flex items-center gap-1 text-xs font-bold text-accent bg-accent/10 px-2 py-0.5 rounded-full">
                          <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
                          {activeCount}
                        </span>
                      )}
                    </Link>
                  )}

                  {/* Sign out */}
                  <button
                    onClick={() => { setDropdownOpen(false); onSignOut(); }}
                    className="w-full flex items-center gap-3 px-4 py-3 text-sm text-red-400 hover:bg-white/10 transition-colors"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                      <polyline points="16 17 21 12 16 7" />
                      <line x1="21" y1="12" x2="9" y2="12" />
                    </svg>
                    Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <button
                onClick={() => onOpenAuth("login")}
                className="text-sm font-medium text-muted hover:text-white px-4 py-2 transition-colors"
              >
                Sign in
              </button>
              <button
                onClick={() => onOpenAuth("signup")}
                className="bg-accent hover:bg-accent-dim text-black font-bold rounded-full px-5 py-2 text-sm transition-all"
              >
                Get started
              </button>
            </>
          )}
        </div>

        {/* Mobile hamburger */}
        <button
          type="button"
          aria-label="Toggle menu"
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((prev) => !prev)}
          className="md:hidden grid place-items-center w-10 h-10 rounded-xl border border-line text-muted hover:text-white"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            {mobileOpen ? <path d="M18 6 6 18M6 6l12 12" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="md:hidden border-t border-line bg-card px-6 py-4 grid gap-3">
          {homeLinks.map(([label, href]) => (
            <a key={href} href={href} onClick={closeMobile} className="text-sm text-muted hover:text-white py-1.5">
              {label}
            </a>
          ))}
          <div className="h-px bg-line my-1" />
          {user ? (
            <>
              <div className="flex items-center gap-2.5 py-1.5">
                <span className="grid place-items-center w-8 h-8 rounded-full bg-accent/20 border border-accent/40">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#22d36b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="8" r="4" />
                    <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
                  </svg>
                </span>
                <div>
                  <p className="text-sm font-medium text-white">{user.name}</p>
                  <p className="text-xs text-muted truncate max-w-[180px]">{user.email}</p>
                </div>
              </div>
              <Link
                to="/dashboard"
                onClick={closeMobile}
                className="flex items-center gap-2 text-sm font-medium text-white py-1.5"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#22d36b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="3" width="7" height="7" rx="1" />
                  <rect x="14" y="3" width="7" height="7" rx="1" />
                  <rect x="3" y="14" width="7" height="7" rx="1" />
                  <rect x="14" y="14" width="7" height="7" rx="1" />
                </svg>
                My projects
                {activeCount > 0 && (
                  <span className="ml-auto text-xs font-bold text-accent">{activeCount} running</span>
                )}
              </Link>
              <button
                onClick={() => { closeMobile(); onSignOut(); }}
                className="flex items-center gap-2 text-left text-sm text-red-400 py-1.5"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
                Sign out
              </button>
            </>
          ) : (
            <div className="flex gap-3 pt-1">
              <button
                onClick={() => { closeMobile(); onOpenAuth("login"); }}
                className="flex-1 border border-line-strong text-white font-medium rounded-full py-2.5 text-sm"
              >
                Sign in
              </button>
              <button
                onClick={() => { closeMobile(); onOpenAuth("signup"); }}
                className="flex-1 bg-accent text-black font-bold rounded-full py-2.5 text-sm"
              >
                Get started
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
}

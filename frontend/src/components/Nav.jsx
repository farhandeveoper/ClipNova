import { useState } from "react";
import { Link, useLocation } from "react-router-dom";

const homeLinks = [
  ["Features", "/#features"],
  ["How it works", "/#how"],
  ["Pricing", "/#pricing"],
  ["FAQ", "/#faq"],
];

export default function Nav({ user, activeCount = 0, onOpenAuth, onSignOut }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const isHome = location.pathname === "/";

  const closeMobile = () => setMobileOpen(false);

  return (
    <header className="sticky top-0 z-30 bg-bg/85 backdrop-blur-md border-b border-line">
      <div className="max-w-[1140px] mx-auto px-6 flex items-center justify-between h-[68px]">
        <Link
          to="/"
          onClick={closeMobile}
          className="flex items-center gap-2.5 font-display font-extrabold text-xl tracking-tight text-white"
        >
          <span className="grid place-items-center w-8 h-8 rounded-lg bg-surface border border-line-strong">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M8 6.5v11l9-5.5-9-5.5Z"
                fill="#22d36b"
                stroke="#22d36b"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <span>
            Clip<span className="text-accent">Nova</span>
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-7 text-sm">
          {isHome ? (
            homeLinks.map(([label, href]) => (
              <a
                key={href}
                href={href}
                className="text-muted hover:text-white transition-colors"
              >
                {label}
              </a>
            ))
          ) : (
            <>
              <Link
                to="/"
                className="text-muted hover:text-white transition-colors"
              >
                Create clips
              </Link>
              {user && (
                <Link
                  to="/dashboard"
                  className={`transition-colors ${
                    location.pathname === "/dashboard"
                      ? "text-white font-medium"
                      : "text-muted hover:text-white"
                  }`}
                >
                  My projects
                </Link>
              )}
            </>
          )}
        </nav>

        <div className="hidden md:flex items-center gap-3">
          {user ? (
            <>
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 text-sm font-medium text-muted hover:text-white px-3.5 py-2 rounded-full border border-line hover:border-line-strong transition-colors"
              >
                <span>My projects</span>
                {activeCount > 0 && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-accent bg-accent/10 px-2 py-0.5 rounded-full">
                    <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
                    {activeCount}
                  </span>
                )}
              </Link>
              <div className="flex items-center gap-2.5 pl-2 border-l border-line">
                <span className="text-sm text-muted max-w-[120px] truncate" title={user.email}>
                  {user.name}
                </span>
                <button
                  onClick={onSignOut}
                  className="text-sm font-medium text-white bg-surface hover:bg-line border border-line-strong rounded-full px-4 py-1.5 transition-colors"
                >
                  Sign out
                </button>
              </div>
            </>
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

        <button
          type="button"
          aria-label="Toggle menu"
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((prev) => !prev)}
          className="md:hidden grid place-items-center w-10 h-10 rounded-xl border border-line text-muted hover:text-white"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            {mobileOpen ? (
              <path d="M18 6 6 18M6 6l12 12" />
            ) : (
              <path d="M4 7h16M4 12h16M4 17h16" />
            )}
          </svg>
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-line bg-card px-6 py-4 grid gap-3">
          {homeLinks.map(([label, href]) => (
            <a
              key={href}
              href={href}
              onClick={closeMobile}
              className="text-sm text-muted hover:text-white py-1.5"
            >
              {label}
            </a>
          ))}
          <div className="h-px bg-line my-1" />
          {user ? (
            <>
              <Link
                to="/dashboard"
                onClick={closeMobile}
                className="text-sm font-medium text-white py-1.5 flex items-center justify-between"
              >
                <span>My projects</span>
                {activeCount > 0 && (
                  <span className="text-xs font-bold text-accent">{activeCount} running</span>
                )}
              </Link>
              <button
                onClick={() => {
                  closeMobile();
                  onSignOut();
                }}
                className="text-left text-sm text-danger py-1.5"
              >
                Sign out ({user.name})
              </button>
            </>
          ) : (
            <div className="flex gap-3 pt-1">
              <button
                onClick={() => {
                  closeMobile();
                  onOpenAuth("login");
                }}
                className="flex-1 border border-line-strong text-white font-medium rounded-full py-2.5 text-sm"
              >
                Sign in
              </button>
              <button
                onClick={() => {
                  closeMobile();
                  onOpenAuth("signup");
                }}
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

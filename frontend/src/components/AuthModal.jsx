import { useEffect, useState } from "react";
import { loginUser, signupUser } from "../services/authService";

export default function AuthModal({
  open = true,
  initialMode = "login",
  standalone = false,
  subtitle = "",
  onClose,
  onSuccess,
}) {
  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setMode(initialMode);
    setError("");
  }, [initialMode, open]);

  useEffect(() => {
    if (standalone || !open) return;
    const onKey = (e) => {
      if (e.key === "Escape" && onClose) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, standalone, onClose]);

  if (!standalone && !open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data =
        mode === "login"
          ? await loginUser({ email, password })
          : await signupUser({ name, email, password });
      onSuccess(data);
    } catch (err) {
      setError(err.message || "Authentication failed.");
    } finally {
      setLoading(false);
    }
  };

  const card = (
    <div className="relative w-full max-w-[440px] bg-card border border-line-strong rounded-[24px] p-7 sm:p-8 shadow-card">
      {!standalone && onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sign in dialog"
          className="absolute top-5 right-5 grid place-items-center w-8 h-8 rounded-full text-muted hover:text-white hover:bg-surface transition-colors"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      )}

      <p className="text-accent font-bold text-xs tracking-[0.14em] uppercase mb-2">
        ClipNova Account
      </p>
      <h2 className="font-display font-bold text-2xl sm:text-3xl text-white">
        {mode === "login" ? "Welcome back" : "Create your account"}
      </h2>
      <p className="text-muted text-sm mt-1.5 mb-6">
        {subtitle ||
          (mode === "login"
            ? "Sign in to access your workspace and generated clips."
            : "Start turning long videos into ready-to-post shorts.")}
      </p>

      <div className="grid grid-cols-2 gap-1 p-1 bg-bg border border-line rounded-xl mb-5 text-sm">
        <button
          type="button"
          onClick={() => {
            setMode("login");
            setError("");
          }}
          className={`py-2 rounded-lg font-medium transition-colors ${
            mode === "login" ? "bg-surface text-white" : "text-muted hover:text-white"
          }`}
        >
          Sign in
        </button>
        <button
          type="button"
          onClick={() => {
            setMode("signup");
            setError("");
          }}
          className={`py-2 rounded-lg font-medium transition-colors ${
            mode === "signup" ? "bg-surface text-white" : "text-muted hover:text-white"
          }`}
        >
          Create account
        </button>
      </div>

      <form className="grid gap-4" onSubmit={handleSubmit}>
        {mode === "signup" && (
          <label className="grid gap-1.5 text-sm">
            <span className="text-muted">Full name</span>
            <input
              name="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Alex Rivera"
              required
              minLength={2}
              autoComplete="name"
              className="bg-bg border border-line focus:border-accent rounded-xl px-4 py-3 text-white placeholder:text-muted/60 outline-none transition-colors"
            />
          </label>
        )}

        <label className="grid gap-1.5 text-sm">
          <span className="text-muted">Email address</span>
          <input
            name="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            required
            autoComplete="email"
            className="bg-bg border border-line focus:border-accent rounded-xl px-4 py-3 text-white placeholder:text-muted/60 outline-none transition-colors"
          />
        </label>

        <label className="grid gap-1.5 text-sm">
          <span className="text-muted">Password</span>
          <div className="relative">
            <input
              name="password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              minLength={8}
              required
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              className="w-full bg-bg border border-line focus:border-accent rounded-xl px-4 py-3 pr-16 text-white placeholder:text-muted/60 outline-none transition-colors"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted hover:text-white px-2 py-1"
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
        </label>

        {error && (
          <div className="rounded-xl bg-danger/10 border border-danger/30 px-3.5 py-2.5 text-sm text-danger">
            {error}
          </div>
        )}

        <button
          disabled={loading}
          className="mt-1 bg-accent hover:bg-accent-dim text-black font-bold rounded-full px-6 py-3 text-sm transition-all disabled:opacity-60"
        >
          {loading
            ? "Please wait…"
            : mode === "login"
              ? "Sign in to ClipNova"
              : "Create account"}
        </button>
      </form>
    </div>
  );

  if (standalone) {
    return (
      <main className="min-h-[75vh] flex items-center justify-center px-6 py-16">
        {card}
      </main>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget && onClose) onClose();
      }}
    >
      {card}
    </div>
  );
}

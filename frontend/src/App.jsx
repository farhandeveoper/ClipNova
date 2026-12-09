import { useCallback, useEffect, useState } from "react";
import Toast from "./components/Toast";
import { Navigate, Route, Routes, useNavigate, useParams } from "react-router-dom";
import useClipJob from "./hooks/useClipJob";
import Nav from "./components/Nav";
import AuthModal from "./components/AuthModal";
import Hero from "./components/Hero";
import Marquee from "./components/Marquee";
import Features from "./components/Features";
import HowItWorks from "./components/HowItWorks";
import Pricing from "./components/Pricing";
import Faq from "./components/Faq";
import Cta from "./components/Cta";
import Footer from "./components/Footer";
import Processing from "./components/Processing";
import Results from "./components/Results";
import Dashboard from "./components/Dashboard";
import { fetchCurrentUser, logoutUser } from "./services/authService";
import { getHealth, listJobs } from "./services/jobService";

function readStoredSession() {
  try {
    const token = localStorage.getItem("clipnova_token");
    const user = JSON.parse(localStorage.getItem("clipnova_user"));
    return token && user ? { token, user } : null;
  } catch {
    return null;
  }
}

function ProjectView({ session }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    job,
    loading,
    error,
    cancel,
    retry,
    rename,
    removeClip,
  } = useClipJob(session?.token, id);

  if (loading) {
    return (
      <main className="max-w-[760px] mx-auto px-6 py-20 text-center">
        <div className="spinner mx-auto mb-4" />
        <p className="text-muted text-sm">Loading project…</p>
      </main>
    );
  }

  if (error || !job) {
    return (
      <main className="max-w-[760px] mx-auto px-6 py-16">
        <div className="bg-card border border-line-strong rounded-[24px] p-8 text-center">
          <h2 className="font-display font-bold text-2xl text-white mb-2">
            Project unavailable
          </h2>
          <p className="text-muted text-sm mb-6">
            {error || "This project could not be found or has expired."}
          </p>
          <div className="flex justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate("/")}
              className="bg-accent text-black font-bold rounded-full px-6 py-2.5 text-sm"
            >
              Create new clips
            </button>
            <button
              type="button"
              onClick={() => navigate("/dashboard")}
              className="bg-surface text-white border border-line-strong rounded-full px-6 py-2.5 text-sm"
            >
              My projects
            </button>
          </div>
        </div>
      </main>
    );
  }

  if (job.status === "done") {
    return (
      <Results
        job={job}
        token={session.token}
        onRename={rename}
        onDeleteClip={removeClip}
        onReset={() => navigate("/")}
      />
    );
  }

  return (
    <Processing
      job={job}
      onCancel={cancel}
      onRetry={retry}
      onNew={() => navigate("/")}
    />
  );
}

export default function App() {
  const [session, setSession] = useState(readStoredSession);
  const [authModal, setAuthModal] = useState({ open: false, mode: "login", subtitle: "" });
  const [pendingAction, setPendingAction] = useState(null);
  const [activeCount, setActiveCount] = useState(0);
  const [health, setHealth] = useState(null);
  const [toast, setToast] = useState(null); // { type, message, onConfirm? }
  const navigate = useNavigate();

  const {
    uploadProgress,
    error,
    setError,
    startYoutube,
    startUpload,
  } = useClipJob(session?.token);

  // Verify stored token & check backend health on mount
  useEffect(() => {
    getHealth()
      .then(setHealth)
      .catch(() => setHealth({ ok: false }));

    if (!session?.token) return;
    fetchCurrentUser(session.token).catch(() => {
      localStorage.removeItem("clipnova_token");
      localStorage.removeItem("clipnova_user");
      setSession(null);
    });
  }, []);

  const refreshActiveCount = useCallback(async () => {
    if (!session?.token) {
      setActiveCount(0);
      return;
    }
    try {
      const jobs = await listJobs(session.token);
      setActiveCount(
        jobs.filter((j) => ["queued", "processing"].includes(j.status)).length
      );
    } catch {
      // Ignore transient polling failures
    }
  }, [session?.token]);

  useEffect(() => {
    refreshActiveCount();
  }, [refreshActiveCount]);

  const applySession = (data) => {
    localStorage.setItem("clipnova_token", data.token);
    localStorage.setItem("clipnova_user", JSON.stringify(data.user));
    setSession({ token: data.token, user: data.user });
    setAuthModal({ open: false, mode: "login", subtitle: "" });
    setToast({ type: "success", message: "Logged in successfully! 🎉" });
  };

  const confirmSignOut = () => {
    setToast({
      type: "confirm",
      message: "Are you sure you want to sign out?",
      onConfirm: async () => {
        setToast(null);
        if (session?.token) await logoutUser(session.token);
        localStorage.removeItem("clipnova_token");
        localStorage.removeItem("clipnova_user");
        setSession(null);
        setActiveCount(0);
        navigate("/");
        setToast({ type: "success", message: "You've been signed out." });
      },
    });
  };

  const signOut = confirmSignOut;

  const handleSubmitYoutube = async (payload) => {
    if (!session) {
      setPendingAction({ type: "youtube", payload });
      setAuthModal({
        open: true,
        mode: "signup",
        subtitle: "Sign in or create a free account to start generating clips.",
      });
      return;
    }
    const created = await startYoutube(payload);
    if (created?.id) {
      refreshActiveCount();
      navigate(`/projects/${created.id}`);
    }
  };

  const handleSubmitUpload = async (payload) => {
    if (!session) {
      setPendingAction({ type: "upload", payload });
      setAuthModal({
        open: true,
        mode: "signup",
        subtitle: "Sign in or create a free account to upload and clip your video.",
      });
      return;
    }
    const created = await startUpload(payload);
    if (created?.id) {
      refreshActiveCount();
      navigate(`/projects/${created.id}`);
    }
  };

  // Automatically continue pending studio submission after signing in
  useEffect(() => {
    if (!session?.token || !pendingAction) return;
    const action = pendingAction;
    setPendingAction(null);
    (async () => {
      const created =
        action.type === "youtube"
          ? await startYoutube(action.payload)
          : await startUpload(action.payload);
      if (created?.id) {
        refreshActiveCount();
        navigate(`/projects/${created.id}`);
      }
    })();
  }, [session?.token, pendingAction]);

  const openAuth = (mode = "login", subtitle = "") => {
    setError("");
    setAuthModal({ open: true, mode, subtitle });
  };

  return (
    <div className="min-h-screen flex flex-col bg-bg text-ink">
      <Nav
        user={session?.user}
        activeCount={activeCount}
        onOpenAuth={(mode) => openAuth(mode)}
        onSignOut={signOut}
      />

      <div className="flex-1">
        <Routes>
          <Route
            path="/"
            element={
              <>
                <Hero
                  onSubmitYoutube={handleSubmitYoutube}
                  onSubmitUpload={handleSubmitUpload}
                  uploadProgress={uploadProgress}
                  error={error}
                  health={health}
                />
                <Marquee />
                <Features />
                <HowItWorks />
                <Pricing
                  onGetStarted={() => {
                    if (session) {
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    } else {
                      openAuth("signup");
                    }
                  }}
                />
                <Faq />
                <Cta
                  onAction={() => {
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                />
              </>
            }
          />

          <Route
            path="/dashboard"
            element={
              session ? (
                <Dashboard
                  token={session.token}
                  onJobsCountChange={setActiveCount}
                />
              ) : (
                <AuthModal
                  standalone
                  initialMode="login"
                  subtitle="Sign in to open your project workspace."
                  onSuccess={applySession}
                />
              )
            }
          />

          <Route
            path="/projects/:id"
            element={
              session ? (
                <ProjectView session={session} />
              ) : (
                <AuthModal
                  standalone
                  initialMode="login"
                  subtitle="Sign in to view this project."
                  onSuccess={applySession}
                />
              )
            }
          />

          <Route
            path="/auth"
            element={
              session ? (
                <Navigate to="/dashboard" replace />
              ) : (
                <AuthModal
                  standalone
                  initialMode="login"
                  onSuccess={(data) => {
                    applySession(data);
                    navigate("/dashboard");
                  }}
                />
              )
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>

      <Footer />

      {toast && (
        <Toast
          type={toast.type}
          message={toast.message}
          onConfirm={toast.onConfirm}
          onClose={() => setToast(null)}
        />
      )}

      <AuthModal
        open={authModal.open}
        initialMode={authModal.mode}
        subtitle={authModal.subtitle}
        onClose={() => {
          setPendingAction(null);
          setAuthModal({ open: false, mode: "login", subtitle: "" });
        }}
        onSuccess={applySession}
      />
    </div>
  );
}

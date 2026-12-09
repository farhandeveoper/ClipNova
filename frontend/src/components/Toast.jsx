import { useEffect } from "react";

/* ── Glassmorphism toast / confirm overlay ── */
export default function Toast({ type = "info", message, onClose, onConfirm }) {
  // Auto-dismiss info/success toasts after 3 s
  useEffect(() => {
    if (type !== "confirm") {
      const t = setTimeout(onClose, 3000);
      return () => clearTimeout(t);
    }
  }, [type, onClose]);

  const isConfirm = type === "confirm";

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center">
      {/* backdrop */}
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={!isConfirm ? onClose : undefined} />

      {/* glass box */}
      <div
        className="relative flex flex-col items-center gap-5 rounded-[20px] px-8 py-7 text-center shadow-2xl"
        style={{
          background: "linear-gradient(135deg, rgba(34,211,107,0.18) 0%, rgba(255,255,255,0.10) 100%)",
          border: "1.5px solid rgba(34,211,107,0.45)",
          backdropFilter: "blur(18px)",
          WebkitBackdropFilter: "blur(18px)",
          minWidth: 300,
          maxWidth: 360,
        }}
      >
        {/* icon */}
        <div
          className="flex items-center justify-center rounded-full"
          style={{
            width: 52,
            height: 52,
            background: isConfirm
              ? "rgba(255,255,255,0.12)"
              : "rgba(34,211,107,0.22)",
            border: "1.5px solid rgba(34,211,107,0.5)",
          }}
        >
          {isConfirm ? (
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" stroke="#22d36b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          ) : (
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path d="M20 6L9 17l-5-5" stroke="#22d36b" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          )}
        </div>

        {/* message */}
        <p className="text-white font-semibold text-base leading-snug">{message}</p>

        {/* actions */}
        {isConfirm ? (
          <div className="flex gap-3 w-full">
            <button
              onClick={onClose}
              className="flex-1 rounded-full py-2 text-sm font-semibold text-white"
              style={{ background: "rgba(255,255,255,0.12)", border: "1px solid rgba(255,255,255,0.22)" }}
            >
              Cancel
            </button>
            <button
              onClick={onConfirm}
              className="flex-1 rounded-full py-2 text-sm font-bold text-black"
              style={{ background: "linear-gradient(90deg,#19b358,#22d36b)" }}
            >
              Yes, Sign out
            </button>
          </div>
        ) : (
          <button
            onClick={onClose}
            className="rounded-full px-6 py-2 text-sm font-bold text-black"
            style={{ background: "linear-gradient(90deg,#19b358,#22d36b)" }}
          >
            OK
          </button>
        )}
      </div>
    </div>
  );
}

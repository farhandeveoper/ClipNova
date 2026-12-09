import Reveal from "./Reveal";

export default function Cta({ onAction }) {
  return (
    <section className="max-w-[1140px] mx-auto px-6 pt-24 pb-6">
      <Reveal className="text-center border border-line-strong rounded-[28px] px-6 py-16 bg-[radial-gradient(520px_220px_at_50%_0%,rgba(34,211,107,0.14),transparent),#0d0f0e]">
        <p className="text-accent font-bold text-xs tracking-[0.14em] uppercase mb-3">
          Ready to publish
        </p>
        <h2
          className="font-display font-bold text-white max-w-[620px] mx-auto mb-7"
          style={{ fontSize: "clamp(1.9rem, 4vw, 2.9rem)" }}
        >
          One long video is a full week of short-form posts.
        </h2>
        <button
          type="button"
          onClick={() => {
            if (onAction) onAction();
            else window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          className="bg-accent hover:bg-accent-dim text-black font-bold rounded-full px-8 py-3.5 text-sm transition-all shadow-glow cursor-pointer"
        >
          Create your first clips
        </button>
      </Reveal>
    </section>
  );
}

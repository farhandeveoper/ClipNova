import Reveal from "./Reveal";

const features = [
  {
    title: "Hook & moment ranking",
    desc: "Scores every part of your transcript for curiosity hooks, questions, numbers, and pacing to surface the strongest 30–60s moments.",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
      </svg>
    ),
  },
  {
    title: "Multi-format social export",
    desc: "Render crisp MP4 clips in 9:16 vertical, 4:5 portrait, or 1:1 square—ready for Shorts, Reels, TikTok, and LinkedIn.",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="7" y="2" width="10" height="20" rx="2" />
        <path d="M12 18h.01" />
      </svg>
    ),
  },
  {
    title: "Synced SRT captions included",
    desc: "Every clip comes with a time-aligned .srt subtitle file generated from Whisper speech recognition in English, Hindi, and more.",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="M7 15h4M15 15h2M7 11h2M13 11h4" />
      </svg>
    ),
  },
  {
    title: "YouTube links or direct upload",
    desc: "Paste any YouTube video, Shorts, or Live URL—or upload your own MP4, MOV, MKV, or WebM file up to 3 GB directly.",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
        <polyline points="17 8 12 3 7 8" />
        <line x1="12" y1="3" x2="12" y2="15" />
      </svg>
    ),
  },
  {
    title: "Built for long recordings",
    desc: "Processes multi-hour podcasts and interviews in manageable chunks with live progress updates and safe background queueing.",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="9" />
        <polyline points="12 7 12 12 15 14" />
      </svg>
    ),
  },
  {
    title: "Preview, curate & ZIP export",
    desc: "Stream every clip immediately, delete ones you don't need, and download individual MP4s or everything together in one ZIP.",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
        <polyline points="7 10 12 15 17 10" />
        <line x1="12" y1="15" x2="12" y2="3" />
      </svg>
    ),
  },
];

export default function Features() {
  return (
    <section id="features" className="max-w-[1140px] mx-auto px-6 pt-24 pb-6">
      <Reveal>
        <p className="text-accent font-bold text-xs tracking-[0.14em] uppercase mb-3">
          Features
        </p>
        <h2
          className="font-display font-bold text-white mb-3"
          style={{ fontSize: "clamp(1.9rem, 4vw, 2.85rem)" }}
        >
          Everything you need to clip faster
        </h2>
        <p className="text-muted max-w-[540px] mb-10">
          Built around a streamlined creator workflow—zero timeline scrubbing, no bloated editors.
        </p>
      </Reveal>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {features.map((f) => (
          <Reveal key={f.title}>
            <article className="bg-card border border-line rounded-[22px] p-6 h-full transition-all duration-200 hover:border-line-strong hover:-translate-y-0.5">
              <div className="w-10 h-10 rounded-xl bg-accent/10 border border-accent/20 text-accent grid place-items-center mb-4">
                {f.icon}
              </div>
              <h3 className="font-display font-semibold text-lg text-white mb-2">
                {f.title}
              </h3>
              <p className="text-muted text-sm leading-relaxed">{f.desc}</p>
            </article>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

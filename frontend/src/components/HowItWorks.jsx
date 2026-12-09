import Reveal from "./Reveal";

const steps = [
  {
    step: "01",
    title: "Add your source video",
    desc: "Paste any public YouTube link or upload a video file. Choose how many clips, aspect ratio, and language.",
  },
  {
    step: "02",
    title: "AI transcribes & ranks moments",
    desc: "Whisper transcribes speech accurately, then our highlight engine identifies complete, high-retention segments.",
  },
  {
    step: "03",
    title: "Review & export everywhere",
    desc: "Preview clips right in your workspace, grab synced .srt subtitles, or download all clips in a single ZIP.",
  },
];

export default function HowItWorks() {
  return (
    <section id="how" className="max-w-[1140px] mx-auto px-6 pt-24 pb-6">
      <Reveal>
        <p className="text-accent font-bold text-xs tracking-[0.14em] uppercase mb-3">
          How it works
        </p>
        <h2
          className="font-display font-bold text-white mb-10"
          style={{ fontSize: "clamp(1.9rem, 4vw, 2.85rem)" }}
        >
          Three steps from long-form to Shorts
        </h2>
      </Reveal>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {steps.map((s) => (
          <Reveal key={s.step}>
            <article className="bg-card border border-line rounded-[22px] p-7 h-full flex flex-col justify-between transition-all duration-200 hover:border-line-strong">
              <div>
                <span className="inline-flex items-center justify-center rounded-full bg-accent/10 border border-accent/25 text-accent font-display font-bold text-xs px-3 py-1 mb-5">
                  Step {s.step}
                </span>
                <h3 className="font-display font-semibold text-xl text-white mb-2.5">
                  {s.title}
                </h3>
                <p className="text-muted text-sm leading-relaxed">{s.desc}</p>
              </div>
            </article>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

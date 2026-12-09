import Reveal from "./Reveal";
import "./Faq.css";

const faqs = [
  [
    "Which videos and file formats are supported?",
    "You can paste any public YouTube watch, Shorts, or Live URL, or upload MP4, MOV, MKV, WebM, AVI, or M4V files up to 3 GB. Please only use videos you own or have permission to repurpose.",
  ],
  [
    "How long does clip generation take?",
    "It depends on video length and whether you're running on CPU or GPU. Short videos finish in a couple of minutes, while multi-hour podcasts queue safely in the background and show live progress in your dashboard.",
  ],
  [
    "Does ClipNova support Hindi and other languages?",
    "Yes. Whisper automatically detects spoken languages including English and Hindi, or you can lock a specific language before starting a project.",
  ],
  [
    "How are clip boundaries chosen?",
    "ClipNova evaluates transcript hooks, questions, energy, and sentence endings so clips run cleanly (typically 30–60 seconds) without cutting off mid-thought.",
  ],
  [
    "How long are my clips stored?",
    "Generated clips and subtitle files remain available in your workspace for 7 days by default, or until you delete them manually.",
  ],
];

export default function Faq() {
  return (
    <section id="faq" className="max-w-[780px] mx-auto px-6 pt-24 pb-6">
      <Reveal>
        <p className="text-accent font-bold text-xs tracking-[0.14em] uppercase mb-3">
          FAQ
        </p>
        <h2
          className="font-display font-bold text-white mb-8"
          style={{ fontSize: "clamp(1.9rem, 4vw, 2.85rem)" }}
        >
          Common questions
        </h2>
      </Reveal>
      <Reveal>
        <div className="bg-card border border-line rounded-[24px] px-6 sm:px-8">
          {faqs.map(([q, a]) => (
            <details key={q}>
              <summary className="font-display font-semibold text-base sm:text-lg text-white">
                {q}
              </summary>
              <p className="text-muted text-sm mt-3 leading-relaxed">{a}</p>
            </details>
          ))}
        </div>
      </Reveal>
    </section>
  );
}

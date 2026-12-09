import Reveal from "./Reveal";
import "./Pricing.css";

const plans = [
  {
    name: "Starter",
    price: "$0",
    note: "Great for trying ClipNova",
    items: [
      "YouTube link & local file upload",
      "Up to 15 clips per video",
      "9:16, 4:5 & 1:1 exports",
      "Synced .srt subtitle files",
    ],
  },
  {
    name: "Pro",
    price: "$15",
    note: "For active solo creators",
    items: [
      "Long podcasts up to 10 hours",
      "Priority processing queue",
      "One-click ZIP downloads",
      "7-day project history",
    ],
    hot: true,
  },
  {
    name: "Team",
    price: "$49",
    note: "For agencies & studios",
    items: [
      "Unlimited monthly projects",
      "Multi-language Whisper AI",
      "Batch highlight scoring",
      "Dedicated workspace support",
    ],
  },
];

export default function Pricing({ onGetStarted }) {
  return (
    <section id="pricing" className="max-w-[1140px] mx-auto px-6 pt-24 pb-6">
      <Reveal>
        <p className="text-accent font-bold text-xs tracking-[0.14em] uppercase mb-3">
          Pricing
        </p>
        <h2
          className="font-display font-bold text-white mb-10"
          style={{ fontSize: "clamp(1.9rem, 4vw, 2.85rem)" }}
        >
          Simple plans that scale with your channel
        </h2>
      </Reveal>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {plans.map((p) => (
          <Reveal key={p.name}>
            <article
              className={`relative flex flex-col bg-card border rounded-[24px] p-7 h-full transition-all duration-200 ${
                p.hot
                  ? "border-accent shadow-glow"
                  : "border-line hover:border-line-strong"
              }`}
            >
              {p.hot && (
                <span className="absolute -top-3 left-6 bg-accent text-black rounded-full px-3.5 py-0.5 text-xs font-bold">
                  Most popular
                </span>
              )}
              <h3 className="font-display font-semibold text-xl text-white">
                {p.name}
              </h3>
              <p className="font-display font-extrabold text-5xl text-white mt-3">
                {p.price}
                <small className="text-base text-muted font-normal">/mo</small>
              </p>
              <p className="text-muted text-sm mt-1.5">{p.note}</p>

              <ul className="plan-list text-sm text-white/90">
                {p.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>

              <button
                type="button"
                onClick={() => onGetStarted?.(p.name)}
                className={`w-full text-center rounded-full px-6 py-3 text-sm font-bold transition-all cursor-pointer ${
                  p.hot
                    ? "bg-accent hover:bg-accent-dim text-black"
                    : "bg-surface hover:bg-line text-white border border-line-strong"
                }`}
              >
                Get started
              </button>
            </article>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

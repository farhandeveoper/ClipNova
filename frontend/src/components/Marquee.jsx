const items = [
  "YouTube Shorts",
  "TikTok",
  "Instagram Reels",
  "Facebook Reels",
  "LinkedIn Video",
  "X Video",
];

export default function Marquee() {
  return (
    <div
      className="overflow-hidden border-y border-line py-5 bg-card/40"
      aria-label="Made for short-form platforms"
    >
      <div className="marquee-track">
        {[...items, ...items, ...items, ...items].map((label, i) => (
          <span
            key={i}
            className="font-display font-bold text-base sm:text-lg text-muted/60 whitespace-nowrap flex items-center gap-6"
          >
            <span>{label}</span>
            <span className="w-1.5 h-1.5 rounded-full bg-accent/40" aria-hidden="true" />
          </span>
        ))}
      </div>
    </div>
  );
}

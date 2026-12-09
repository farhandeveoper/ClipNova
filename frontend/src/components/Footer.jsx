import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="max-w-[1140px] mx-auto px-6 py-12 mt-20 border-t border-line flex flex-col sm:flex-row items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <Link to="/" className="font-display font-extrabold text-xl tracking-tight text-white">
          Clip<span className="text-accent">Nova</span>
        </Link>
        <span className="text-xs text-muted border-l border-line pl-3">
          AI Video Clipping Studio
        </span>
      </div>
      <div className="flex items-center gap-6 text-sm text-muted">
        <a href="/#features" className="hover:text-white transition-colors">
          Features
        </a>
        <a href="/#how" className="hover:text-white transition-colors">
          How it works
        </a>
        <a href="/#pricing" className="hover:text-white transition-colors">
          Pricing
        </a>
        <span>© {new Date().getFullYear()} ClipNova</span>
      </div>
    </footer>
  );
}

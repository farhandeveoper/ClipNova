/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    colors: {
      transparent: "transparent",
      current: "currentColor",
      black: "#000000",
      white: "#ffffff",
      bg: "#050706",
      card: "#0d0f0e",
      surface: "#141715",
      line: "#222624",
      "line-strong": "#323834",
      ink: "#ffffff",
      muted: "#9aa39d",
      accent: "#22d36b",
      "accent-dim": "#19b358",
      danger: "#ff7a7a",
    },
    extend: {
      fontFamily: {
        sans: ['"DM Sans"', "system-ui", "sans-serif"],
        display: ['"Bricolage Grotesque"', "system-ui", "sans-serif"],
      },
      boxShadow: {
        glow: "0 0 0 1px rgba(34, 211, 107, 0.28), 0 16px 40px -12px rgba(34, 211, 107, 0.18)",
        card: "0 1px 0 0 rgba(255, 255, 255, 0.04) inset, 0 20px 50px -24px rgba(0, 0, 0, 0.9)",
      },
    },
  },
  plugins: [],
};

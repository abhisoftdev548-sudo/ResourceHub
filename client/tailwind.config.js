/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        highlight: {
          DEFAULT: "hsl(var(--highlight))",
          foreground: "hsl(var(--highlight-foreground))",
        },
        margin: "hsl(var(--margin))",
        rule: "hsl(var(--rule))",
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      fontFamily: {
        sans: ["'Hanken Grotesk Variable'", "system-ui", "-apple-system", "Segoe UI", "sans-serif"],
        display: ["'Newsreader Variable'", "Georgia", "'Times New Roman'", "serif"],
      },
      keyframes: {
        // Cards: one short rise on mount. transform + opacity only.
        "card-in": {
          from: { opacity: "0", transform: "translate3d(0, 10px, 0)" },
          to: { opacity: "1", transform: "translate3d(0, 0, 0)" },
        },
        // Hero sheets deal onto the desk once, then stay still.
        "sheet-in": {
          from: { opacity: "0", transform: "translate3d(-50%, 28px, 0) rotate(0deg) scale(0.96)" },
          to: {
            opacity: "1",
            transform: "translate3d(calc(-50% + var(--x, 0%)), var(--y, 0%), 0) rotate(var(--r, 0deg)) scale(1)",
          },
        },
        "menu-in": {
          from: { opacity: "0", transform: "translate3d(0, -8px, 0)" },
          to: { opacity: "1", transform: "translate3d(0, 0, 0)" },
        },
        "fade-up": {
          from: { opacity: "0", transform: "translateY(16px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "scale-in": {
          from: { opacity: "0", transform: "scale(0.97)" },
          to: { opacity: "1", transform: "scale(1)" },
        },
      },
      animation: {
        "card-in": "card-in 0.38s cubic-bezier(0.22, 1, 0.36, 1) backwards",
        "sheet-in": "sheet-in 0.8s cubic-bezier(0.22, 1, 0.36, 1) both",
        "menu-in": "menu-in 0.18s ease-out both",
        "fade-up": "fade-up 0.5s ease-out both",
        "scale-in": "scale-in 0.2s ease-out both",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};

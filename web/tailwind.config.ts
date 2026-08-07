import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    container: {
      center: true,
      padding: "1.5rem",
      screens: { "2xl": "1280px" },
    },
    extend: {
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        display: ["var(--font-sora)", "var(--font-inter)", "system-ui", "sans-serif"],
        mono: ["var(--font-jetbrains)", "ui-monospace", "monospace"],
      },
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
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        brand: {
          navy: {
            DEFAULT: "#0a1128",
            light: "#0f1a3c",
            lighter: "#16234d",
          },
          royal: {
            DEFAULT: "#2749c9",
            light: "#3a63e8",
            dark: "#1e3a9f",
          },
          electric: {
            DEFAULT: "#3b82f6",
            light: "#60a5fa",
            bright: "#38bdf8",
            glow: "#22d3ee",
          },
          emerald: {
            DEFAULT: "#10b981",
            light: "#34d399",
            dark: "#059669",
          },
          gold: {
            DEFAULT: "#c9a227",
            light: "#dcbb4f",
            dark: "#9a7c12",
          },
          slate: {
            soft: "#f5f7fb",
          },
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 4px)",
        sm: "calc(var(--radius) - 8px)",
        xl: "calc(var(--radius) + 6px)",
        "2xl": "calc(var(--radius) + 12px)",
      },
      boxShadow: {
        soft: "0 2px 12px -2px rgba(10, 17, 40, 0.06), 0 1px 4px -2px rgba(10, 17, 40, 0.04)",
        card: "0 1px 2px rgba(10,17,40,0.04), 0 8px 24px -8px rgba(10,17,40,0.08)",
        lift: "0 12px 40px -12px rgba(10,17,40,0.18)",
        glow: "0 0 0 1px rgba(39,73,201,0.06), 0 8px 32px -12px rgba(39,73,201,0.30)",
        "inner-line": "inset 0 1px 0 0 rgba(255,255,255,0.06)",
      },
      backgroundImage: {
        "navy-grid":
          "linear-gradient(to right, rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.04) 1px, transparent 1px)",
        "dot-grid":
          "radial-gradient(circle, rgba(10,17,40,0.08) 1px, transparent 1px)",
        "dot-grid-dark":
          "radial-gradient(circle, rgba(255,255,255,0.07) 1px, transparent 1px)",
        "hero-mesh":
          "radial-gradient(ellipse 80% 50% at 50% -20%, rgba(59,130,246,0.18), transparent), radial-gradient(ellipse 40% 40% at 90% 10%, rgba(34,211,238,0.10), transparent), radial-gradient(ellipse 40% 40% at 10% 20%, rgba(16,185,129,0.08), transparent)",
        "gradient-primary":
          "linear-gradient(135deg, #2749c9 0%, #3b82f6 45%, #38bdf8 100%)",
        "gradient-emerald":
          "linear-gradient(135deg, #059669 0%, #10b981 50%, #34d399 100%)",
        "gradient-aurora":
          "conic-gradient(from 210deg at 50% 50%, #2749c9, #3b82f6, #38bdf8, #10b981, #2749c9)",
      },
      keyframes: {
        shimmer: {
          "100%": { transform: "translateX(100%)" },
        },
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
        "pulse-ring": {
          "0%": { transform: "scale(0.9)", opacity: "0.6" },
          "70%": { transform: "scale(1.4)", opacity: "0" },
          "100%": { transform: "scale(1.4)", opacity: "0" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-10px)" },
        },
        aurora: {
          "0%": { backgroundPosition: "0% 50%" },
          "50%": { backgroundPosition: "100% 50%" },
          "100%": { backgroundPosition: "0% 50%" },
        },
        marquee: {
          "0%": { transform: "translateX(0)" },
          "100%": { transform: "translateX(-50%)" },
        },
        "ticker-tape": {
          "0%": { transform: "translateX(0)" },
          "100%": { transform: "translateX(-100%)" },
        },
      },
      animation: {
        shimmer: "shimmer 2s infinite",
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "pulse-ring": "pulse-ring 2.5s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        float: "float 6s ease-in-out infinite",
        aurora: "aurora 12s ease infinite",
        marquee: "marquee 40s linear infinite",
        "ticker-tape": "ticker-tape 60s linear infinite",
      },
      transitionTimingFunction: {
        spring: "cubic-bezier(0.34, 1.56, 0.64, 1)",
        smooth: "cubic-bezier(0.22, 1, 0.36, 1)",
      },
      spacing: {
        4.5: "1.125rem",
        18: "4.5rem",
      },
    },
  },
  plugins: [animate],
};

export default config;

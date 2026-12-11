import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./hooks/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "Manrope Variable",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "BlinkMacSystemFont",
          '"Segoe UI"',
          "sans-serif",
        ],
        display: [
          "Fraunces Variable",
          '"Iowan Old Style"',
          "Georgia",
          "Cambria",
          "serif",
        ],
        mono: [
          "SFMono-Regular",
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "monospace",
        ],
        serif: ['"Iowan Old Style"', "Georgia", "Cambria", "serif"],
      },
      colors: {
        canvas: "#F5F1EA",
        "canvas-deep": "#EDE6D9",
        surface: "#FFFDF9",
        ink: "#211D18",
        "ink-muted": "#746A5B",
        line: "#E6DDD0",
        teal: {
          50: "#EEF7F4",
          100: "#D8EBE6",
          200: "#B9DAD3",
          300: "#8AC2B9",
          400: "#5FA79E",
          500: "#3C8C83",
          600: "#2A726B",
          700: "#1E5C56",
          800: "#164A45",
          900: "#103B37",
          950: "#0B2B28",
        },
        gold: {
          50: "#FBF5E7",
          100: "#F5E9CE",
          200: "#EAD3A4",
          300: "#DCBA76",
          400: "#C99D4B",
          500: "#B27F2F",
          600: "#956525",
          700: "#77501F",
          800: "#5C3E1C",
          900: "#432D15",
        },
        sage: {
          50: "#EFF4ED",
          100: "#DDE8D9",
          200: "#C0D4BA",
          300: "#9AB892",
          400: "#74976B",
          500: "#557A4D",
          600: "#42623C",
          700: "#354E31",
        },
        clay: {
          50: "#FAEDE7",
          100: "#F4D9CD",
          200: "#E8B8A3",
          300: "#D89174",
          400: "#C66A4A",
          500: "#AA4E31",
          600: "#8C3D27",
          700: "#70311F",
        },
      },
      boxShadow: {
        card: "0 1px 2px rgba(41, 32, 23, 0.04), 0 8px 24px -18px rgba(41, 32, 23, 0.18)",
        "card-hover":
          "0 16px 36px -20px rgba(41, 32, 23, 0.24), 0 2px 6px -2px rgba(41, 32, 23, 0.06)",
        sheet:
          "-28px 0 72px -32px rgba(41, 32, 23, 0.3), -1px 0 0 rgba(41, 32, 23, 0.05)",
        glow: "0 0 0 6px rgba(178, 127, 47, 0.1)",
      },
      keyframes: {
        "slide-down": {
          from: { opacity: "0", transform: "translateY(-12px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "slide-up": {
          from: { opacity: "0", transform: "translateY(10px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in": {
          from: { opacity: "0" },
          to: { opacity: "1" },
        },
        "fade-out": {
          from: { opacity: "1" },
          to: { opacity: "0" },
        },
        "overlay-in": {
          from: { opacity: "0" },
          to: { opacity: "1" },
        },
        "sheet-in": {
          from: { transform: "translateX(100%)" },
          to: { transform: "translateX(0)" },
        },
        "sheet-out": {
          from: { transform: "translateX(0)" },
          to: { transform: "translateX(100%)" },
        },
        "dialog-in": {
          from: { opacity: "0", transform: "translateY(12px) scale(0.97)" },
          to: { opacity: "1", transform: "translateY(0) scale(1)" },
        },
        "dialog-out": {
          from: { opacity: "1", transform: "translateY(0) scale(1)" },
          to: { opacity: "0", transform: "translateY(8px) scale(0.98)" },
        },
        "dialog-content-in": {
          from: {
            opacity: "0",
            transform: "translate(-50%, calc(-50% + 12px)) scale(0.97)",
          },
          to: {
            opacity: "1",
            transform: "translate(-50%, -50%) scale(1)",
          },
        },
        "dialog-content-out": {
          from: {
            opacity: "1",
            transform: "translate(-50%, -50%) scale(1)",
          },
          to: {
            opacity: "0",
            transform: "translate(-50%, calc(-50% + 8px)) scale(0.98)",
          },
        },
        "pop-in": {
          "0%": { opacity: "0", transform: "scale(0.6)" },
          "60%": { opacity: "1", transform: "scale(1.08)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
        "ring-pulse": {
          "0%": { transform: "scale(0.8)", opacity: "0.7" },
          "70%": { transform: "scale(1.5)", opacity: "0" },
          "100%": { transform: "scale(1.5)", opacity: "0" },
        },
        "cursor-ripple": {
          "0%": { transform: "scale(0.3)", opacity: "0.85" },
          "70%": { opacity: "0.25" },
          "100%": { transform: "scale(1.7)", opacity: "0" },
        },
        "cursor-tap": {
          "0%, 100%": { transform: "scale(1)" },
          "40%": { transform: "scale(0.82)" },
        },
        shake: {
          "0%, 100%": { transform: "translateX(0)" },
          "20%": { transform: "translateX(-6px)" },
          "40%": { transform: "translateX(6px)" },
          "60%": { transform: "translateX(-4px)" },
          "80%": { transform: "translateX(4px)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-600px 0" },
          "100%": { backgroundPosition: "600px 0" },
        },
        progress: {
          "0%": { width: "0%" },
          "100%": { width: "100%" },
        },
        "soft-pulse": {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.45" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-4px)" },
        },
        "bar-grow": {
          from: { transform: "scaleX(0)" },
          to: { transform: "scaleX(1)" },
        },
      },
      animation: {
        "slide-down": "slide-down 300ms ease-out both",
        "slide-up": "slide-up 240ms ease-out both",
        "fade-in": "fade-in 240ms ease-out both",
        "fade-out": "fade-out 160ms ease-in both",
        "overlay-in": "overlay-in 200ms ease-out both",
        "sheet-in": "sheet-in 220ms ease-out both",
        "sheet-out": "sheet-out 180ms ease-in both",
        "dialog-in": "dialog-in 220ms cubic-bezier(0.16, 1, 0.3, 1) both",
        "dialog-out": "dialog-out 160ms ease-in both",
        "dialog-content-in":
          "dialog-content-in 220ms cubic-bezier(0.16, 1, 0.3, 1) both",
        "dialog-content-out": "dialog-content-out 160ms ease-in both",
        "pop-in": "pop-in 420ms cubic-bezier(0.16, 1, 0.3, 1) both",
        "ring-pulse": "ring-pulse 1.8s ease-out infinite",
        "cursor-ripple": "cursor-ripple 900ms ease-out both",
        "cursor-tap": "cursor-tap 220ms ease-out both",
        shake: "shake 480ms cubic-bezier(0.36, 0.07, 0.19, 0.97) both",
        shimmer: "shimmer 1.6s linear infinite",
        progress: "progress 1.3s ease-out both",
        "soft-pulse": "soft-pulse 1.8s ease-in-out infinite",
        float: "float 3s ease-in-out infinite",
        "bar-grow": "bar-grow 500ms ease-out both",
      },
    },
  },
  plugins: [],
};

export default config;

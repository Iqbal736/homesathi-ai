import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["'Segoe UI'", "Roboto", "'Noto Sans'", "system-ui", "sans-serif"],
        display: ["Georgia", "'Cambria'", "'Times New Roman'", "serif"],
      },
      colors: {
        cream: {
          50: "#FFFDF9",
          100: "#FDF8EE",
          200: "#F7ECD9",
        },
        terracotta: {
          50: "#FEF4F0",
          100: "#FDE5DC",
          500: "#D96B43",
          600: "#C2552F",
          700: "#9E4021",
        },
        sage: {
          50: "#F3F7F4",
          100: "#E2ECE5",
          500: "#4E7C5D",
          600: "#3D654A",
          700: "#2F503A",
        },
        saffron: {
          50: "#FFFBEB",
          100: "#FEF3C7",
          400: "#FBBF24",
          500: "#D97706",
          600: "#B45309",
        },
      },
      keyframes: {
        pulseRing: {
          "0%": { transform: "scale(0.95)", opacity: "0.7" },
          "70%": { transform: "scale(1.25)", opacity: "0" },
          "100%": { transform: "scale(1.25)", opacity: "0" },
        },
        floatSlow: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-4px)" },
        },
      },
      animation: {
        "pulse-ring": "pulseRing 1.8s cubic-bezier(0.24, 0, 0.38, 1) infinite",
        "float-slow": "floatSlow 3.5s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
export default config;

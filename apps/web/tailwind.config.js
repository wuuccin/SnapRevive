/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        night: {
          DEFAULT: "#0a0617",
          2: "#130c24",
          3: "#1a1030",
        },
        ink: { DEFAULT: "#ede9fe", soft: "#c4b5fd", dim: "#9d8dc5" },
        violet: {
          50: "#f5f0ff",
          100: "#ede9fe",
          200: "#ddd6fe",
          300: "#c4b5fd",
          400: "#b8a9fc",
          500: "#a78bfa",
          600: "#8b5cf6",
          700: "#7c3aed",
          800: "#6d28d9",
          900: "#5b21b6",
          950: "#2e1065",
        },
        amber: {
          200: "#fde68a",
          300: "#fde047",
          400: "#fcd34d",
          500: "#fbbf24",
        },
        crystal: {
          bg: "rgba(19,12,36,0.7)",
          border: "rgba(168,85,247,0.25)",
        },
        danger: "#f87171",
        success: "#34d399",
      },
      fontFamily: {
        display: ['"Cinzel Decorative"', '"Cinzel"', '"Noto Serif SC"', "Georgia", "serif"],
        "cn-display": ['"ZCOOL XiaoWei"', '"Noto Serif SC"', "serif"],
        serif: ['"Noto Serif SC"', '"ZCOOL XiaoWei"', "Georgia", "serif"],
      },
      fontSize: {
        xs: ["0.875rem", { lineHeight: "1.375rem" }],   // 14px（上一版13px）
        sm: ["0.9375rem", { lineHeight: "1.5rem" }],     // 15px（不变，作为"中等"基准）
        base: ["1.0625rem", { lineHeight: "1.65rem" }],  // 17px（上一版15px）
        lg: ["1.25rem", { lineHeight: "1.75rem" }],      // 20px（tailwind 默认 18px → 20px）
        xl: ["1.5rem", { lineHeight: "1.85rem" }],       // 24px（tailwind 默认 20px → 24px）
        "2xl": ["1.875rem", { lineHeight: "2.15rem" }],  // 30px（tailwind 默认 24px → 30px）
      },
      spacing: {
        "3.5": "0.875rem",   // 14px
        "4.5": "1.125rem",   // 18px
        "5.5": "1.375rem",   // 22px
      },
      boxShadow: {
        crystal: "0 0 0 1px rgba(168,85,247,0.15), 0 4px 20px -8px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.04)",
        lift: "0 0 0 1px rgba(168,85,247,0.3), 0 0 40px -5px rgba(168,85,247,0.5), 0 12px 40px -12px rgba(0,0,0,0.7)",
        spell: "0 0 0 2px rgba(168,85,247,0.4), 0 0 30px 2px rgba(168,85,247,0.35), 0 0 60px 4px rgba(251,191,36,0.15)",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(10px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "scale-in": {
          "0%": { opacity: "0", transform: "scale(0.96)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
        twinkle: {
          "0%, 100%": { opacity: "0.15" },
          "50%": { opacity: "0.9" },
        },
        "spell-pulse": {
          "0%, 100%": {
            boxShadow:
              "0 0 0 2px rgba(168,85,247,0.4), 0 0 20px 2px rgba(168,85,247,0.3)",
          },
          "50%": {
            boxShadow:
              "0 0 0 2px rgba(251,191,36,0.5), 0 0 35px 4px rgba(168,85,247,0.45)",
          },
        },
        "orbit-cw": {
          "0%": { transform: "rotate(0deg)" },
          "100%": { transform: "rotate(360deg)" },
        },
        "orbit-ccw": {
          "0%": { transform: "rotate(360deg)" },
          "100%": { transform: "rotate(0deg)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.5s ease-out both",
        "scale-in": "scale-in 0.4s ease-out both",
        twinkle: "twinkle 3s ease-in-out infinite",
        "spell-pulse": "spell-pulse 2.5s ease-in-out infinite",
        "orbit-cw": "orbit-cw 1.4s linear infinite",
        "orbit-ccw": "orbit-ccw 1.8s linear infinite",
      },
    },
  },
  plugins: [],
};

import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        forest: {
          50: "#EEF5F1",
          100: "#D5E6DC",
          200: "#ACCDBC",
          300: "#7CB097",
          400: "#4E8D70",
          500: "#2C6B50",
          600: "#1D513B",
          700: "#153D2C",
          800: "#102E21",
          900: "#0A2017",
          950: "#06140E",
        },
        cream: {
          50: "#FDFCF8",
          100: "#FAF7F0",
          200: "#F4EDE0",
          300: "#EDE4D3",
          400: "#E0D1B8",
        },
        sand: {
          100: "#F5EFE6",
          200: "#EADFCC",
          300: "#DECBA9",
          400: "#C9AD7F",
          500: "#B28E56",
        },
        gold: {
          300: "#E7CA7D",
          400: "#D4AF37",
          500: "#C89B3C",
          600: "#A67C23",
        },
      },
      fontFamily: {
        serif: ["var(--font-playfair)", "Georgia", "serif"],
        sans: ["var(--font-jakarta)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        luxury: "0 20px 50px -15px rgba(10, 32, 23, 0.14)",
        card: "0 8px 30px rgba(10, 32, 23, 0.06)",
      },
    },
  },
  plugins: [],
};

export default config;

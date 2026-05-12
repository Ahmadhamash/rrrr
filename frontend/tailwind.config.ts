import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}", "./components/**/*.{js,ts,jsx,tsx,mdx}", "./lib/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ink: "#101828",
        mint: "#0f766e",
        reef: "#0891b2",
        gold: "#b7791f",
        rose: "#be123c",
      },
      boxShadow: {
        fintech: "0 18px 60px rgba(16, 24, 40, 0.10)",
      },
    },
  },
  plugins: [],
};

export default config;

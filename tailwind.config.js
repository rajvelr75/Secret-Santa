/** @type {import(''tailwindcss'').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "#C8553D",
          dark: "#A03F2B",
          light: "#F36F56"
        },
        accent: "#F7C873",
        midnight: "#0F172A"
      },
      fontFamily: {
        display: ["'Space Grotesk'", "system-ui", "sans-serif"],
        body: ["'Inter'", "system-ui", "sans-serif"]
      },
      animation: {
        "spin-slow": "spin 6s linear infinite",
        "pulse-slow": "pulse 4s ease-in-out infinite"
      }
    }
  },
  plugins: [require("@tailwindcss/forms")]
};
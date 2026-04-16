import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"] ,
  theme: {
    extend: {
      colors: {
        oat: {
          black: "#0B0B0F",
          red: "#E10600",
          white: "#F8F8F8"
        }
      },
      fontFamily: {
        display: ["Bebas Neue", "sans-serif"],
        body: ["Space Grotesk", "sans-serif"]
      },
      boxShadow: {
        glow: "0 0 30px rgba(225, 6, 0, 0.35)",
        card: "0 20px 60px rgba(0, 0, 0, 0.45)"
      },
      backgroundImage: {
        "radial-red": "radial-gradient(circle at top, rgba(225,6,0,0.45), rgba(11,11,15,0.15) 60%)"
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-10px)" }
        },
        ticker: {
          "0%": { transform: "translateX(0%)" },
          "100%": { transform: "translateX(-50%)" }
        }
      },
      animation: {
        float: "float 6s ease-in-out infinite",
        ticker: "ticker 18s linear infinite"
      }
    }
  },
  plugins: []
} satisfies Config;

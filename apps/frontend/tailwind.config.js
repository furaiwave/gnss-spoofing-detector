/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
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
          glow: "hsl(var(--primary-glow))",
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
        // Cyberpunk/Militech status colors
        safe: "hsl(var(--safe))",
        warning: "hsl(var(--warning))",
        danger: "hsl(var(--danger))",
        critical: "hsl(var(--critical))",
        // Cyberpunk accents
        cyber: {
          green: "hsl(var(--cyber-green))",
          "green-glow": "hsl(var(--cyber-green-glow))",
          cyan: "hsl(var(--cyber-cyan))",
          "cyan-glow": "hsl(var(--cyber-cyan-glow))",
          pink: "hsl(var(--cyber-pink))",
          "pink-glow": "hsl(var(--cyber-pink-glow))",
          orange: "hsl(var(--cyber-orange))",
          "orange-glow": "hsl(var(--cyber-orange-glow))",
          red: "hsl(var(--cyber-red))",
          "red-glow": "hsl(var(--cyber-red-glow))",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      fontFamily: {
        mono: ["JetBrains Mono", "Fira Code", "monospace"],
        sans: ["Rajdhani", "Orbitron", "system-ui", "sans-serif"],
        display: ["Orbitron", "Rajdhani", "system-ui", "sans-serif"],
      },
      backgroundImage: {
        "grid-pattern": "linear-gradient(rgba(0, 255, 65, 0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(0, 255, 65, 0.1) 1px, transparent 1px)",
        "grid-pattern-cyan": "linear-gradient(rgba(0, 255, 255, 0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(0, 255, 255, 0.1) 1px, transparent 1px)",
        "gradient-radial": "radial-gradient(var(--tw-gradient-stops))",
        "gradient-conic": "conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))",
        "scanlines": "repeating-linear-gradient(0deg, rgba(0, 0, 0, 0.3) 0px, rgba(0, 0, 0, 0.3) 1px, transparent 1px, transparent 3px)",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
        "pulse-soft": {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.7" },
        },
        "blink": {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.3" },
        },
        "scanline": {
          "0%": { transform: "translateY(-100%)" },
          "100%": { transform: "translateY(100%)" },
        },
        "glow-pulse": {
          "0%, 100%": { boxShadow: "0 0 5px hsl(var(--primary)), 0 0 10px hsl(var(--primary)), 0 0 15px hsl(var(--primary))" },
          "50%": { boxShadow: "0 0 10px hsl(var(--primary)), 0 0 20px hsl(var(--primary)), 0 0 30px hsl(var(--primary))" },
        },
        "glow-pulse-cyan": {
          "0%, 100%": { boxShadow: "0 0 5px hsl(var(--cyber-cyan)), 0 0 10px hsl(var(--cyber-cyan)), 0 0 15px hsl(var(--cyber-cyan))" },
          "50%": { boxShadow: "0 0 10px hsl(var(--cyber-cyan)), 0 0 20px hsl(var(--cyber-cyan)), 0 0 30px hsl(var(--cyber-cyan))" },
        },
        "glow-pulse-green": {
          "0%, 100%": { boxShadow: "0 0 5px hsl(var(--cyber-green)), 0 0 10px hsl(var(--cyber-green)), 0 0 15px hsl(var(--cyber-green))" },
          "50%": { boxShadow: "0 0 10px hsl(var(--cyber-green)), 0 0 20px hsl(var(--cyber-green)), 0 0 30px hsl(var(--cyber-green))" },
        },
        "glow-pulse-red": {
          "0%, 100%": { boxShadow: "0 0 5px hsl(var(--cyber-red)), 0 0 10px hsl(var(--cyber-red)), 0 0 15px hsl(var(--cyber-red))" },
          "50%": { boxShadow: "0 0 10px hsl(var(--cyber-red)), 0 0 20px hsl(var(--cyber-red)), 0 0 30px hsl(var(--cyber-red))" },
        },
        "text-flicker": {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.8" },
        },
        "border-glow": {
          "0%, 100%": { borderColor: "hsl(var(--primary))" },
          "50%": { borderColor: "hsl(var(--primary-glow))" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "pulse-soft": "pulse-soft 2s ease-in-out infinite",
        "blink": "blink 1s ease-in-out infinite",
        "scanline": "scanline 3s linear infinite",
        "glow-pulse": "glow-pulse 2s ease-in-out infinite",
        "glow-pulse-cyan": "glow-pulse-cyan 2s ease-in-out infinite",
        "glow-pulse-green": "glow-pulse-green 2s ease-in-out infinite",
        "glow-pulse-red": "glow-pulse-red 2s ease-in-out infinite",
        "text-flicker": "text-flicker 0.15s ease-in-out infinite",
        "border-glow": "border-glow 2s ease-in-out infinite",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
}
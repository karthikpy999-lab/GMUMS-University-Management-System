/**
 * Tailwind CSS configuration
 */
const config = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        "gmu-brown": "#542522",
        "gmu-gold": "#E3B559",
        "gmu-cream": "#F3EDE5",
        "gmu-charcoal": "#342723",
        "gmu-muted": "#766A64",
        "gmu-border": "#E3DCD5",
      },
      fontFamily: {
        heading: ['"Ndot 55"', '"Space Grotesk"', '"Avenir Next"', '"Segoe UI"', "sans-serif"],
        body: ["Inter", "-apple-system", "BlinkMacSystemFont", '"Segoe UI"', "Roboto", '"Helvetica Neue"', "Arial", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;

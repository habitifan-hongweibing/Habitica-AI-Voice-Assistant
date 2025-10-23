/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'habitica-dark': '#2e2151',
        'habitica-darker': '#241B3E',
        'habitica-main': '#4e3a6e',
        'habitica-light': '#8773ac',
        'habitica-highlight': '#c697ff',
        'habitica-text': '#ffffff',
        'habitica-text-secondary': '#d0c3e8',
      },
    },
  },
  plugins: [],
}

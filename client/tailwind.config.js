/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        obsidian: '#0B0F19',
        glass: '#151E2E',
        'glass-border': '#26354A',
      }
    },
  },
  plugins: [],
}

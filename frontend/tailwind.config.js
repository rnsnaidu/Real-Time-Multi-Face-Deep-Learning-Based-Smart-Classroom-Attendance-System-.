/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        background: 'var(--background)',
        panel: 'var(--panel)',
        border: 'var(--border)',
        primary: 'var(--primary)',
        accent: 'var(--accent)',
      }
    },
  },
  plugins: [],
}

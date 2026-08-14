/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        farm: {
          50: '#f0fdf4',
          100: '#dcfce7',
          200: '#bbf7d0',
          300: '#86efac',
          400: '#4ade80',
          500: '#22c55e',
          600: '#16a34a',
          700: '#15803d',
          800: '#166534',
          900: '#14532d',
          950: '#052e16',
        },
        earth: {
          50: '#fdfbf7',
          100: '#f7f2e8',
          200: '#efe3cf',
          300: '#e1cca9',
          400: '#ceac7b',
          500: '#be9255',
          600: '#a97a45',
          700: '#8c5f3a',
          800: '#734e34',
          900: '#60412e',
        }
      }
    },
  },
  plugins: [],
}

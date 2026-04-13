/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        dark: {
          900: '#0a0a0b',
          800: '#121214',
          700: '#1c1c1f',
          600: '#26262b',
        },
        aqua: {
          500: '#00d1ff',
          600: '#00b8e6',
        }
      }
    },
  },
  plugins: [],
}

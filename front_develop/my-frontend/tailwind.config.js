/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,jsx}",
  ],
  theme: {
    extend: {
      colors: {
        gold: "#D4AF37",
        goldLight: "#F2D57C"
      },
    },
  },
  plugins: [],
}


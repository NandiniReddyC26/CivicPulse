/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['Plus Jakarta Sans', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        brand: {
          50: '#eef6ff', 100: '#d9ecff', 200: '#bcddff', 300: '#8ec7ff',
          400: '#59a7ff', 500: '#3385fc', 600: '#1c66f5', 700: '#1551e1',
          800: '#1843b6', 900: '#1a3c8f', 950: '#142654',
        },
      },
    },
  },
  plugins: [],
};

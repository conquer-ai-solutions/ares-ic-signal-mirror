/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          700: '#1A3050',
          800: '#132238',
          900: '#0B1929',
        },
        gold: {
          300: '#E8D08A',
          500: '#C9A84C',
        },
      },
    },
  },
  plugins: [],
}


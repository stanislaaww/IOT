/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f2f7f0',
          100: '#e0ecdb',
          200: '#c3dab9',
          300: '#9cc08e',
          400: '#6fa062',
          500: '#4f8345',
          600: '#3b6835',
          700: '#30532c',
          800: '#284325',
          900: '#21381f',
        },
        cream: '#f7f5ef',
        earth: '#7a5c3e',
      },
      borderRadius: {
        card: '1.25rem',
      },
      minHeight: {
        touch: '44px',
      },
      minWidth: {
        touch: '44px',
      },
    },
  },
  plugins: [],
};

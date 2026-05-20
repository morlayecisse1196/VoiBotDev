/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50:  '#e8f5f0',
          100: '#c3e8d9',
          400: '#34c38f',
          500: '#1D9E75',
          600: '#178A62',
          700: '#116E4D',
          900: '#0a3d27',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 2px 16px rgba(0,0,0,.10)',
        'card-hover': '0 8px 32px rgba(29,158,117,.18)',
      },
      animation: {
        'wave': 'wave 1.2s ease-in-out infinite',
        'slide-up': 'slideUp 0.3s ease-out',
        'fade-in': 'fadeIn 0.25s ease',
        'spin-slow': 'spin 2s linear infinite',
      },
      keyframes: {
        wave: {
          '0%, 100%': { transform: 'scaleY(0.5)', opacity: '0.5' },
          '50%':       { transform: 'scaleY(1.4)', opacity: '1' },
        },
        slideUp: {
          from: { opacity: '0', transform: 'translateY(16px)' },
          to:   { opacity: '1', transform: 'translateY(0)' },
        },
        fadeIn: {
          from: { opacity: '0' },
          to:   { opacity: '1' },
        },
      },
    },
  },
  plugins: [],
}

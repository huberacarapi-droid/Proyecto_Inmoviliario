/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Identidad corporativa InmoMind AI
        navy: {
          50: '#EEF2F8', 100: '#D6DFEC', 200: '#AEBFD9', 300: '#7C95BD', 400: '#4D6B9E',
          500: '#2E4D80', 600: '#1C3763', 700: '#142C51', 800: '#0D2240', 900: '#081629', 950: '#040D1A',
        },
        brand: {
          50: '#FEF3EB', 100: '#FDE2CF', 200: '#FAC29E', 300: '#F59C64', 400: '#EF7F37',
          500: '#E86A17', 600: '#C85511', 700: '#A14212', 800: '#813616', 900: '#692F15',
        },
        cyan: {
          50: '#EBF9FC', 100: '#CDEFF6', 200: '#9DDEEC', 300: '#62C6DD', 400: '#2EADC8',
          500: '#1598B5', 600: '#127A93', 700: '#146277', 800: '#175162', 900: '#174453',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(13,34,64,.04), 0 8px 24px -12px rgba(13,34,64,.12)',
        lift: '0 2px 4px rgba(13,34,64,.06), 0 20px 40px -16px rgba(13,34,64,.25)',
      },
      borderRadius: { '4xl': '2rem' },
      keyframes: {
        'fade-in': { from: { opacity: 0, transform: 'translateY(6px)' }, to: { opacity: 1, transform: 'none' } },
        pulseDot: { '0%,80%,100%': { opacity: 0.25 }, '40%': { opacity: 1 } },
      },
      animation: {
        'fade-in': 'fade-in .35s ease-out both',
        'pulse-dot': 'pulseDot 1.2s infinite ease-in-out',
      },
    },
  },
  plugins: [],
};

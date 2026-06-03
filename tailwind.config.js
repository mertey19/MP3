/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // App surface scale (dark, slightly blue-tinted charcoal)
        base: '#08080c',
        surface: {
          DEFAULT: '#101017',
          raised: '#16161f',
          hover: '#1e1e2a',
          border: '#262633',
        },
        // Text ink scale
        ink: {
          DEFAULT: '#f3f3f7',
          soft: '#a6a6b4',
          faint: '#6b6b7b',
        },
        // Brand accent (violet -> fuchsia identity)
        brand: {
          DEFAULT: '#8b5cf6',
          strong: '#7c3aed',
          soft: '#a78bfa',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        glow: '0 0 0 1px rgba(139,92,246,0.25), 0 8px 30px -8px rgba(139,92,246,0.45)',
        card: '0 8px 24px -12px rgba(0,0,0,0.6)',
      },
      keyframes: {
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'slide-up': {
          '0%': { opacity: '0', transform: 'translateY(14px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'scale-in': {
          '0%': { opacity: '0', transform: 'scale(0.96)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        equalize: {
          '0%, 100%': { transform: 'scaleY(0.35)' },
          '50%': { transform: 'scaleY(1)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 0.3s ease-out',
        'slide-up': 'slide-up 0.28s cubic-bezier(0.22, 1, 0.36, 1)',
        'scale-in': 'scale-in 0.18s ease-out',
        equalize: 'equalize 0.9s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};

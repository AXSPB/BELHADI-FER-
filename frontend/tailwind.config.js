/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f0f0ff',
          100: '#e0e1ff',
          200: '#c4c6ff',
          300: '#a29bff',
          400: '#8b5cf6',
          500: '#7c3aed',
          600: '#6d28d9',
          700: '#5b21b6',
          800: '#4c1d95',
          900: '#3b1478',
        },
        neon: {
          purple: '#a855f7',
          blue: '#3b82f6',
          cyan: '#06b6d4',
          green: '#10b981',
          pink: '#ec4899',
        },
        dark: {
          50: '#f8fafc',
          100: '#1e1e2e',
          200: '#181825',
          300: '#131320',
          400: '#0f0f1a',
          500: '#0a0a12',
        },
        glass: {
          100: 'rgba(255,255,255,0.05)',
          200: 'rgba(255,255,255,0.08)',
          300: 'rgba(255,255,255,0.12)',
        },
      },
      backgroundImage: {
        'gradient-brand': 'linear-gradient(135deg, #7c3aed 0%, #3b82f6 100%)',
        'gradient-dark': 'linear-gradient(180deg, #1e1e2e 0%, #131320 100%)',
        'gradient-glow': 'radial-gradient(ellipse at top, rgba(124,58,237,0.3), transparent 70%)',
        'gradient-card': 'linear-gradient(135deg, rgba(255,255,255,0.05) 0%, rgba(255,255,255,0.02) 100%)',
      },
      boxShadow: {
        'neon-purple': '0 0 20px rgba(168,85,247,0.4)',
        'neon-blue': '0 0 20px rgba(59,130,246,0.4)',
        'neon-green': '0 0 20px rgba(16,185,129,0.4)',
        'glass': '0 8px 32px rgba(0,0,0,0.37)',
        'card': '0 4px 24px rgba(0,0,0,0.3)',
      },
      backdropBlur: { xs: '2px' },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'glow': 'glow 2s ease-in-out infinite alternate',
        'slide-in': 'slideIn 0.3s ease-out',
        'fade-in': 'fadeIn 0.2s ease-out',
      },
      keyframes: {
        glow: { from: { boxShadow: '0 0 10px rgba(124,58,237,0.3)' }, to: { boxShadow: '0 0 20px rgba(124,58,237,0.6)' } },
        slideIn: { from: { transform: 'translateX(-10px)', opacity: '0' }, to: { transform: 'translateX(0)', opacity: '1' } },
        fadeIn: { from: { opacity: '0' }, to: { opacity: '1' } },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
    },
  },
  plugins: [],
};

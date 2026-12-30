import type { Config } from 'tailwindcss'

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#F5F3ED',
        'paper-deep': '#EBE8DF',
        ink: '#202630',
        fog: '#EBE8DF',
        kikiz: '#1554A5',
        marker: '#F2C94C',
      },
      fontFamily: {
        display: ['Lato', 'Arial', 'sans-serif'],
        editorial: ['EB Garamond', 'Georgia', 'serif'],
        sans: ['Lato', 'Estedad Variable', 'sans-serif'],
        fa: ['Estedad Variable', 'sans-serif'],
        mono: ['Courier New', 'monospace'],
      },
    },
  },
  plugins: [],
} satisfies Config

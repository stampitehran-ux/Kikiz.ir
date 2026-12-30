import type { Config } from 'tailwindcss'

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#0C0C0C',
        fog: '#D7E2EA',
        kikiz: '#376BB6',
      },
      fontFamily: {
        display: ['EB Garamond', 'Georgia', 'serif'],
        sans: ['Lato', 'Estedad Variable', 'sans-serif'],
        fa: ['Estedad Variable', 'sans-serif'],
      },
    },
  },
  plugins: [],
} satisfies Config

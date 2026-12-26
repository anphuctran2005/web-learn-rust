/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'Consolas', 'monospace'],
      },
      colors: {
        canvas: '#0f1115',
        panel: '#161a21',
        raised: '#1e232c',
        line: '#2b313c',
        ink: '#e8eaee',
        muted: '#a0a8b5',
        rust: { DEFAULT: '#e07a45', soft: '#f0a077' },
        done: '#5fbf8f',
        doing: '#e3b54f',
        danger: '#ef7f7a',
      },
    },
  },
  plugins: [],
};

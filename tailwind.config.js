const token = (name) => `rgb(var(--${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    borderRadius: { none: '0', DEFAULT: '2px', full: '9999px' },
    extend: {
      fontFamily: {
        sans: ['"Fira Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        slab: ['"Alfa Slab One"', 'Rockwell', 'Georgia', 'serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'Consolas', 'monospace'],
      },
      // Giá trị sáng và tối nằm trong src/index.css.
      colors: {
        canvas: token('canvas'),
        surface: token('surface'),
        line: token('line'),
        ink: token('ink'),
        muted: token('muted'),
        ok: token('ok'),
        warn: token('warn'),
        danger: token('danger'),
        // Màu của cột mốc đang hiển thị, đổi theo thuộc tính data-ms.
        ms: { DEFAULT: token('ms'), on: token('ms-on'), ink: token('ms-ink') },
      },
    },
  },
  plugins: [],
};

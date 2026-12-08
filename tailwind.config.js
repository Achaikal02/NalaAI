/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        bg: '#0a0e16', bg2: '#0e1420', panel: '#121a29', panel2: '#172236',
        line: '#22304a', line2: '#2c3d5c', ink: '#e7ecf6', soft: '#9aa8c2', mute: '#6f7f9c',
        blue: '#7aa2ff', mint: '#47d7c3', coral: '#ff7b7b', sun: '#ffcf6b', violet: '#b49cff',
      },
      fontFamily: {
        sans: ['"Inter Variable"', 'Inter', 'system-ui', 'sans-serif'],
        display: ['Sora', '"Inter Variable"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      maxWidth: { read: '740px' },
    },
  },
  plugins: [],
}

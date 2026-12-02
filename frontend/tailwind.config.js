/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/App.jsx',
    './src/main.jsx',
    './src/components/**/*.{js,jsx,ts,tsx}',
    './src/screens/**/*.{js,jsx,ts,tsx}',
  ],
  corePlugins: {
    preflight: false,
  },
  theme: {
    extend: {
      colors: {
        obsidian: {
          950: '#000000',
          900: '#0a0a0d',
          850: '#141418',
          800: '#202024',
        },
        chrome: {
          100: '#f5f5f7',
          200: '#d1d5db',
          300: '#9ca3af',
          500: '#6b7280',
          700: '#3f3f46',
        },
        accent: {
          cool: '#64d2ff',
          coolDim: '#38bdf8',
        },
        risk: {
          low: '#22c55e',
          moderate: '#f59e0b',
          high: '#f97316',
          severe: '#ef4444',
        },
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
        sans: ['"Inter"', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

import type { Config } from 'tailwindcss';
const config: Config = { content: ['./app/**/*.{js,ts,jsx,tsx}', './components/**/*.{js,ts,jsx,tsx}'], theme: { extend: { fontFamily: { sans: ['var(--font-vazirmatn)', 'sans-serif'] }, colors: { ink: '#080b14', panel: '#101625', muted: '#8993a8', violet: '#8b7cff' }, boxShadow: { glow: '0 0 70px rgba(139,124,255,.18)' } } }, plugins: [] };
export default config;

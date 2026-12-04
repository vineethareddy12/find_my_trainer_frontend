import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          primary: '#550000',
          primaryDark: '#3D0000',
          secondary: '#800000',
          light: '#F9F3F3',
          soft: '#F5E8E8',
          hover: '#FCF8F8',
          border: '#E8DADA',
          text: '#222222',
          muted: '#5C4B4B',
          placeholder: '#8A7676',
        },
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      borderRadius: {
        card: '12px',
        control: '8px',
      },
    },
  },
  plugins: [],
};

export default config;

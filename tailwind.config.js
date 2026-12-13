/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#FFF8F7',
        surface: '#FFFFFF',
        ink: '#2A2326',
        sub: '#8A7F84',
        line: '#F0E6E4',
        lovely: { DEFAULT: '#F43F5E', 100: '#FFE4E6', 50: '#FFF1F2' },
        sage: { DEFAULT: '#5D9C79', 100: '#E8F1EA' },
        lavender: { DEFAULT: '#8E7CC3', 100: '#EFEAF7' },
        event: { DEFAULT: '#FB923C', 100: '#FFEDD5' },
        impulse: { DEFAULT: '#FB7185', 100: '#FFE4E6' },
      },
      borderRadius: {
        card: '24px',
        sheet: '32px',
      },
      boxShadow: {
        soft: '0 8px 24px rgba(42,35,38,.06)',
        lift: '0 16px 40px rgba(42,35,38,.12)',
      },
      fontFamily: {
        sans: [
          'Pretendard Variable',
          'Pretendard',
          '-apple-system',
          'BlinkMacSystemFont',
          'Apple SD Gothic Neo',
          'Malgun Gothic',
          'system-ui',
          'sans-serif',
        ],
      },
    },
  },
  plugins: [],
};

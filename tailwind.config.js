/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        background: 'rgb(var(--rgb-bg) / <alpha-value>)',
        surface: 'rgb(var(--rgb-surface) / <alpha-value>)',
        mist: 'rgb(var(--rgb-primary-soft) / <alpha-value>)',
        primary: 'rgb(var(--rgb-text-main) / <alpha-value>)',
        accent: 'rgb(var(--rgb-primary) / <alpha-value>)',
        muted: 'rgb(var(--rgb-text-muted) / <alpha-value>)',
        border: 'rgb(var(--rgb-border) / <alpha-value>)',
        success: 'rgb(var(--rgb-success) / <alpha-value>)',
        danger: 'rgb(var(--rgb-danger) / <alpha-value>)',
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
}

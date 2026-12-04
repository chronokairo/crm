/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/**/*.{ts,tsx}',
    '../shared/src/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: '#0a0a0a',
        secondary: '#2563eb',
        background: '#fafafa',
        surface: '#ffffff',
        'surface-container': '#f2f2f2',
        'surface-container-low': '#fafafa',
        'surface-container-high': '#ececec',
        'on-surface': '#0a0a0a',
        'on-surface-variant': '#626262',
        'on-primary': '#ffffff',
        'primary-container': '#f2f2f2',
        'secondary-container': '#f2f2f2',
        'outline-variant': '#dedede',
        error: '#0a0a0a',
      },
      fontFamily: {
        'body-md': ['Inter', 'system-ui', 'sans-serif'],
        'headline-md': ['Inter', 'Helvetica', 'Arial', 'sans-serif'],
        'label-md': ['Inter', 'system-ui', 'sans-serif'],
        'button': ['Inter', 'system-ui', 'sans-serif'],
        'mono': ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', 'monospace'],
      },
      fontSize: {
        'body-md': '0.9375rem',
        'headline-md': '1.25rem',
        'label-md': '0.75rem',
        'button': '0.875rem',
      },
      spacing: {
        'margin-desktop': '2rem',
      },
    },
  },
  plugins: [],
};

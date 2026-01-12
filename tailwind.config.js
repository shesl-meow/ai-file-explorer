const { heroui } = require("@heroui/react");

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/renderer/**/*.{js,ts,jsx,tsx}",
    "./node_modules/@heroui/theme/dist/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Neutral color palette from coolors.co
        // https://coolors.co/palette/f8f9fa-e9ecef-dee2e6-ced4da-adb5bd-6c757d-495057-343a40-212529
        neutral: {
          50: '#f8f9fa',   // Lightest - backgrounds
          100: '#e9ecef',  // Light gray - secondary backgrounds
          200: '#dee2e6',  // Borders
          300: '#ced4da',  // Disabled states
          400: '#adb5bd',  // Secondary text, inactive icons
          500: '#6c757d',  // Body text
          600: '#495057',  // Headings
          700: '#343a40',  // Strong emphasis
          800: '#212529',  // Darkest
        },
        // Finder-like UI colors (using coolors.co neutral palette)
        finder: {
          sidebar: '#f8f9fa',           // neutral-50
          selected: 'rgba(0, 111, 238, 0.1)',
          hover: '#e9ecef',             // neutral-100
          border: '#dee2e6',            // neutral-200
          'border-dark': '#ced4da',     // neutral-300
          scrollbar: {
            thumb: '#adb5bd',           // neutral-400
            'thumb-hover': '#6c757d',   // neutral-500
          },
          selection: 'rgba(0, 111, 238, 0.3)',
        },
        // File type icon colors
        filetype: {
          folder: '#64B5F6',
          symlink: '#90CAF9',
          image: '#66BB6A',
          video: '#EF5350',
          audio: '#AB47BC',
          code: '#42A5F5',
          document: '#FF7043',
          spreadsheet: '#66BB6A',
          presentation: '#FFA726',
          archive: '#8D6E63',
          config: '#78909C',
          unknown: '#9E9E9E',
        },
        // UI colors
        ui: {
          background: '#f5f5f7',
          foreground: '#1d1d1f',
          panel: 'rgba(255, 255, 255, 0.95)',
          backdrop: 'rgba(0, 0, 0, 0.4)',
          modal: 'rgba(245, 245, 250, 0.95)',
        },
      },
    },
  },
  darkMode: "class",
  plugins: [heroui({
    themes: {
      light: {
        colors: {
          background: "#f5f5f7",
          foreground: "#1d1d1f",
          primary: {
            50: "#e6f1fe",
            100: "#cce3fd",
            200: "#99c7fb",
            300: "#66aaf9",
            400: "#338ef7",
            500: "#006FEE",
            600: "#005bc4",
            700: "#004493",
            800: "#002e62",
            900: "#001731",
            DEFAULT: "#006FEE",
            foreground: "#ffffff",
          },
        },
      },
      dark: {
        colors: {
          background: "#1d1d1f",
          foreground: "#f5f5f7",
        },
      },
    },
  })],
};

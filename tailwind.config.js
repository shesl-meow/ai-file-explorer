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
        // Finder-like UI colors
        finder: {
          sidebar: 'rgba(245, 245, 247, 0.9)',
          selected: 'rgba(0, 111, 238, 0.1)',
          hover: 'rgba(0, 0, 0, 0.04)',
          border: 'rgba(0, 0, 0, 0.05)',
          'border-dark': 'rgba(0, 0, 0, 0.1)',
          scrollbar: {
            thumb: 'rgba(0, 0, 0, 0.2)',
            'thumb-hover': 'rgba(0, 0, 0, 0.3)',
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

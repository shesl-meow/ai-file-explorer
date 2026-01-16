const { heroui } = require("@heroui/react");

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/renderer/**/*.{js,ts,jsx,tsx}",
    "./node_modules/@heroui/theme/dist/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'Noto Sans SC', 'system-ui', '-apple-system', 'sans-serif'],
      },
      fontSize: {
        // 统一字体大小系统 (稍小)
        'xxs': ['10px', { lineHeight: '14px' }],      // 超小: 时间戳、标签
        'xs': ['11px', { lineHeight: '16px' }],       // 小: 次要文本、辅助信息
        'sm': ['12px', { lineHeight: '18px' }],       // 中小: 正文、列表项
        'base': ['13px', { lineHeight: '20px' }],     // 基础: 主要正文
        'md': ['14px', { lineHeight: '22px' }],       // 中等: 标题、强调
        'lg': ['16px', { lineHeight: '24px' }],       // 大: 大标题
      },
      colors: {
        // Slate color palette (from Tailwind CSS default, matching reference design)
        slate: {
          50: '#f8fafc',
          100: '#f1f5f9',
          200: '#e2e8f0',
          300: '#cbd5e1',
          400: '#94a3b8',
          500: '#64748b',
          600: '#475569',
          700: '#334155',
          800: '#1e293b',
          900: '#0f172a',
        },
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
        // Finder-like UI colors (using slate for cleaner look)
        finder: {
          sidebar: '#f8fafc',           // slate-50
          selected: 'rgba(37, 99, 235, 0.1)',  // blue-600 at 10% opacity
          hover: '#f1f5f9',             // slate-100
          border: '#e2e8f0',            // slate-200
          'border-dark': '#cbd5e1',     // slate-300
          scrollbar: {
            thumb: '#cbd5e1',           // slate-300
            'thumb-hover': '#94a3b8',   // slate-400
          },
          selection: 'rgba(37, 99, 235, 0.2)',  // blue-600 at 20% opacity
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
          background: "#f8fafc",  // slate-50 for cleaner look
          foreground: "#1e293b",  // slate-800
          primary: {
            50: "#eff6ff",
            100: "#dbeafe",
            200: "#bfdbfe",
            300: "#93c5fd",
            400: "#60a5fa",
            500: "#3b82f6",  // Vibrant blue-500
            600: "#2563eb",  // blue-600, matching reference
            700: "#1d4ed8",
            800: "#1e40af",
            900: "#1e3a8a",
            DEFAULT: "#2563eb",  // blue-600 as default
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

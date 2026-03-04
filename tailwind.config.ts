import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        iaso: {
          950: '#1e1b4b',
          800: '#3730a3',
          600: '#4f46e5',
          400: '#818cf8',
          100: '#e0e7ff',
        },
      },
    },
  },
  plugins: [],
}

export default config

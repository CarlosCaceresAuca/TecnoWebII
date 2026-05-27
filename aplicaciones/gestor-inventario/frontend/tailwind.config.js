/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    darkMode: 'class',
    theme: {
        extend: {
            colors: {
                // Map Tailwind colors to CSS variables defined in index.css
                bg: {
                    primary: 'var(--bg-primary)', // Light: #f9fafb, Dark: #0f172a
                    secondary: 'var(--bg-secondary)', // Light: #ffffff, Dark: #1e293b
                    tertiary: 'var(--bg-tertiary)', // Light: #f3f4f6, Dark: #334155
                },
                text: {
                    primary: 'var(--text-primary)', // Light: #111827, Dark: #f1f5f9
                    secondary: 'var(--text-secondary)', // Light: #6b7280, Dark: #cbd5e1
                    tertiary: 'var(--text-tertiary)', // Light: #9ca3af, Dark: #94a3b8
                },
                border: {
                    DEFAULT: 'var(--border-color)', // Light: #e5e7eb, Dark: #334155
                    light: 'var(--border-light)', // Light: #f3f4f6, Dark: #475569
                },
                primary: {
                    50: '#f0f9ff',
                    100: '#e0f2fe',
                    200: '#bae6fd',
                    300: '#7dd3fc',
                    400: '#38bdf8',
                    500: '#0ea5e9',
                    600: '#0284c7',
                    700: '#0369a1',
                    800: '#075985',
                    900: '#0c4a6e',
                },
            },
        },
    },
    plugins: [],
}

// /** @type {import('tailwindcss').Config} */
// export default {
//   content: ['./index.html', './src/**/*.{js,jsx}'],
//   darkMode: 'class',
//   theme: {
//     extend: {
//       colors: {
//         primary: {
//           50:  '#E6F1FB',
//           100: '#B5D4F4',
//           500: '#378ADD',
//           600: '#185FA5',
//           800: '#0C447C',
//         },
//         success: { 50: '#EAF3DE', 600: '#3B6D11' },
//         warning: { 50: '#FAEEDA', 600: '#854F0B' },
//         danger:  { 50: '#FCEBEB', 600: '#A32D2D' },
//       },
//       fontFamily: {
//         sans: ['Inter', 'system-ui', 'sans-serif'],
//       },
//     },
//   },
//   plugins: [],
// }
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: {
          50:  '#E6F1FB',
          100: '#B5D4F4',
          400: '#5BA3E8',
          500: '#378ADD',
          600: '#185FA5',
          800: '#0C447C',
          900: '#042C53',
        },
        success: {
          50:  '#EAF3DE',
          600: '#3B6D11',
        },
        warning: {
          50:  '#FAEEDA',
          600: '#854F0B',
        },
        danger: {
          50:  '#FCEBEB',
          600: '#A32D2D',
        },
      },
    },
  },
  plugins: [],
}
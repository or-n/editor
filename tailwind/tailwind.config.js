module.exports = {
  content: ["../src/**/*.gleam", "../index.html"],
  theme: {
    extend: {
      fontFamily: {
        lato: ['Lato', 'sans-serif'],
        audiowide: ['Audiowide', 'cursive'],
        firacode: ['Fira Code', 'monospace'],
      },
      screens: {
        // 'tall': { 'raw': '(min-height: 1200px)' }
        'tall': { 'raw': '(min-height: 2560px) and (orientation: portrait)' }
      }
    },
  },
  plugins: [],
}

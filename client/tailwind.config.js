export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#F2F4F6', // color-1: texto principal y bordes
        mist: '#C9D1D9',  // color-2: texto secundario
        brand: '#85CED1', // color-3: color principal de la marca
        steel: '#5B6672', // color-4: superficies de botones
        night: '#1E252C', // color-5: fondo

        // Escala gris invertida para modo oscuro. Las clases slate-* usan la paleta.
        slate: {
          50: '#1E252C',
          100: '#5B6672',
          200: '#5B6672',
          300: '#5B6672',
          400: '#5B6672',
          500: '#C9D1D9',
          600: '#C9D1D9',
          700: '#F2F4F6',
          800: '#F2F4F6',
          900: '#F2F4F6',
        },
      },
    },
  },
  plugins: [],
};

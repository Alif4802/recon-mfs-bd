/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      // Design language: a working paper ledger, not a generic SaaS dashboard.
      // Palette is drawn from taka-note green + rubber-stamp ink colors,
      // since the whole product is "does the ink in this ledger match the ink in that one."
      colors: {
        paper: {
          DEFAULT: '#F2F5F1', // soft sage-tinted paper, not warm cream
          raised: '#FFFFFF',
          line: '#DDE3DC', // ledger rule lines
        },
        ink: {
          DEFAULT: '#16211C', // near-black forest-charcoal, primary text
          soft: '#48534C', // secondary text
          faint: '#8A938C',
        },
        taka: {
          DEFAULT: '#146356', // deep taka-note green — brand + "matched" state
          dark: '#0E4A41',
          light: '#E4EFEA',
        },
        stamp: {
          red: '#9B3B34', // AMOUNT_MISMATCH / DUPLICATE / MALFORMED — oxblood ink
          redLight: '#F6E7E5',
          amber: '#A9711F', // PARTIAL / FEE_DRIFT — mustard ink
          amberLight: '#F5EBDA',
          slate: '#5B6660', // ORPHAN — pending, not yet failed
          slateLight: '#E9ECE9',
        },
      },
      fontFamily: {
        // Deliberate trio: geometric display + institutional body + tabular mono.
        // Avoids the generic Inter-everywhere look; Plex was literally drawn for data-heavy UI.
        display: ['"Space Grotesk"', 'sans-serif'],
        body: ['"IBM Plex Sans"', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'monospace'],
      },
      letterSpacing: {
        stamp: '0.08em',
      },
      boxShadow: {
        stamp: 'inset 0 0 0 1.5px currentColor',
      },
      borderRadius: {
        ledger: '2px', // sharp-ish corners — paper, not bubbly SaaS cards
      },
    },
  },
  plugins: [],
};

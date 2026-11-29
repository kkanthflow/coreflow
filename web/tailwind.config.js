/** @type {import('tailwindcss').Config} */
// Neutral ramp with the faint green undertone of the brand charcoal, so stray gray utilities match.
const grove = {
  50: '#F7F7F3', 100: '#EFEFE9', 200: '#E2E2DA', 300: '#CDCEC5', 400: '#A3A69D', 500: '#7A7E77',
  600: '#5D625C', 700: '#474C47', 800: '#2F3430', 900: '#1E2420', 950: '#121614',
};

// Token colors resolve to RGB triplets in index.css so opacity modifiers work.
const token = (name) => `rgb(var(--c-${name}) / <alpha-value>)`;

export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        // Typography tokens (defined in index.css): one family, Manrope, for the whole product.
        sans: 'var(--font-sans)',
        display: 'var(--font-display)',
        // font-mono is used across the product as a label/figure style (tags, IDs, amounts), so it
        // stays Manrope with tabular numerals. Real code (<code>, <pre>, <kbd>, .t-code) uses font-code.
        mono: 'var(--font-sans)',
        code: 'var(--font-code)',
      },
      colors: {
        // Core tokens
        bg: token('bg'),
        surface: {
          DEFAULT: token('surface'),
          1: token('surface'),
          2: token('surface-2'),
          3: token('surface-3'),
          elevated: token('elevated'),
        },
        line: {
          DEFAULT: token('line'),
          strong: token('line-strong'),
        },
        ink: token('ink'),
        main: token('ink'),
        muted: token('muted'),
        faint: token('faint'),
        accent: {
          DEFAULT: token('accent'),
          hover: token('accent-hover'),
          fg: token('accent-fg'),
          soft: token('brand-soft'),
        },
        success: token('success'),
        warning: token('warning'),
        danger: token('danger'),
        info: token('info'),
        ledger: token('ledger'),
        sidebar: token('sidebar'),
        elevated: token('elevated'),
        'brand-soft': token('brand-soft'),
        bronze: token('bronze'),
        oxblood: token('oxblood'),
        brass: token('brass'),
        // Overlay scrim: deep green-charcoal, so dimmed screens stay on-brand rather than grey-black
        scrim: '#101412',
        ember: token('ember'),
        umber: token('umber'),
        beige: token('beige'),
        // The approved brand colours, fixed (for brand moments that must not follow the theme)
        brand: {
          green: '#5D866C',
          bronze: '#C2A68C',
          beige: '#E6D8C3',
          ivory: '#F5F5F0',
          charcoal: '#1E2420',
          forest: '#2C3A32',
          // Earlier names, mapped onto the new palette so nothing falls back to the old one
          ink: '#1E2420',
          bone: '#F5F5F0',
          ember: '#5D866C',
          umber: '#2C3A32',
          oxblood: '#7D5F45',
          sand: '#C2A68C',
          obsidian: '#1E2420',
          'smoked-bronze': '#7D5F45',
          'antique-brass': '#C2A68C',
        },
        terracotta: token('terracotta'),
        sand: token('sand'),
        sage: token('sage'),
        chart: {
          1: token('chart-1'), 2: token('chart-2'), 3: token('chart-3'),
          4: token('chart-4'), 5: token('chart-5'), 6: token('chart-6'),
        },

        // Legacy aliases — kept so existing screens map onto the same tokens
        app: token('bg'),
        'card-bg': token('surface'),
        hover: token('surface-2'),
        divider: token('line'),
        'surface-1': token('surface'),
        'surface-2': token('surface-2'),
        'surface-3': token('surface-3'),
        'surface-elevated': token('elevated'),
        'border-subtle': token('line'),
        'border-strong': token('line-strong'),
        'text-primary': token('ink'),
        'text-muted': token('muted'),
        text: {
          DEFAULT: token('ink'),
          primary: token('ink'),
          muted: token('muted'),
        },
        'focus-ring': 'rgb(var(--c-accent) / 0.4)',
        border: {
          DEFAULT: token('line'),
          subtle: token('line'),
          strong: token('line-strong'),
        },
        input: token('line'),
        ring: token('accent'),
        background: token('bg'),
        foreground: token('ink'),
        primary: { DEFAULT: token('accent'), foreground: token('accent-fg') },
        secondary: { DEFAULT: token('surface-2'), foreground: token('ink') },
        destructive: { DEFAULT: token('danger'), foreground: token('surface') },

        // Neutral ramps follow the brand charcoal so stray utility grays match the palette
        zinc: grove,
        slate: grove,
        gray: grove,
        neutral: grove,
        stone: grove,
      },
      // Accent as *text* uses a separate token so it meets AA in both themes,
      // while fills keep a colour that carries white text.
      textColor: {
        accent: {
          DEFAULT: token('accent-text'),
          hover: token('accent-text'),
          text: token('accent-text'),
          fg: token('accent-fg'),
        },
      },
      fontSize: {
        '2xs': ['0.6875rem', { lineHeight: '1rem' }], // 11
        xs: ['0.75rem', { lineHeight: '1.125rem' }], // 12
        sm: ['0.8125rem', { lineHeight: '1.25rem' }], // 13
        md: ['0.875rem', { lineHeight: '1.3125rem' }], // 14 — default body text
        base: ['0.9375rem', { lineHeight: '1.5rem' }], // 15
        lg: ['1.0625rem', { lineHeight: '1.625rem' }], // 17
        xl: ['1.25rem', { lineHeight: '1.75rem' }], // 20
        '2xl': ['1.5rem', { lineHeight: '2rem' }], // 24
        '3xl': ['1.875rem', { lineHeight: '2.25rem' }], // 30
        '4xl': ['2.25rem', { lineHeight: '2.625rem' }], // 36
        '5xl': ['3rem', { lineHeight: '3.25rem' }], // 48
        '6xl': ['3.5rem', { lineHeight: '3.75rem' }], // 56
      },
      borderRadius: {
        sm: '4px',
        DEFAULT: '6px',
        md: '6px',
        // Public pages (marketing, sign-in, sign-up) use this scale as approved. The signed-in app
        // tightens it inside its own shell: see "Signed-in radius family" in index.css.
        lg: '8px',
        xl: '10px',
        '2xl': '12px',
        '3xl': '16px',
      },
      boxShadow: {
        '2xs': 'var(--shadow-xs)',
        xs: 'var(--shadow-xs)',
        sm: 'var(--shadow-sm)',
        DEFAULT: 'var(--shadow-sm)',
        md: 'var(--shadow-md)',
        lg: 'var(--shadow-lg)',
        xl: 'var(--shadow-lg)',
        '2xl': 'var(--shadow-lg)',
      },
      letterSpacing: {
        wide: '0.02em',
        wider: '0.06em',
        widest: '0.1em',
      },
    },
  },
  plugins: [],
};

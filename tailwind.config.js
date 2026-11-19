/** @type {import('tailwindcss').Config} */
const defaultColors = require("tailwindcss/colors")

const PASTEL_LIGHT = 2 / 3
const PASTEL_DARK = 0.8

const CHROMATIC = [
  "red", "orange", "amber", "yellow", "lime", "green", "emerald", "teal",
  "cyan", "sky", "blue", "indigo", "violet", "purple", "fuchsia", "pink", "rose",
]

function hexToHsl(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  const d = max - min
  if (!d) return [0, 0, l * 100]
  const s = d / (1 - Math.abs(2 * l - 1))
  const h =
    max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  return [(h * 60 + 360) % 360, s * 100, l * 100]
}

const round = (n) => Math.round(n * 10) / 10

const hueScale = (scale) =>
  Object.fromEntries(
    Object.entries(scale).map(([shade, hex]) => {
      const [h, s, l] = hexToHsl(hex)
      return [
        shade,
        `hsl(${round(h)} calc(${round(s)}% * var(--pastel, 1)) ${round(l)}% / <alpha-value>)`,
      ]
    }),
  )

const pastelHues = Object.fromEntries(
  CHROMATIC.map((name) => [name, hueScale(defaultColors[name])]),
)

const SOFTENED = [
  "colorPopupHeader", "colorPlay", "colorPlayBorder", "colorHover",
  "colorPressed", "colorLink", "colorLinkHover", "colorLinkActive",
  "colorError", "colorHighlight",
]

function soften(color, factor) {
  if (/^#[0-9a-f]{6}$/i.test(color)) {
    const [h, s, l] = hexToHsl(color)
    return `hsl(${round(h)}, ${round(s * factor)}%, ${round(l)}%)`
  }
  const m = color.match(/^hsl\((\d+), (\d+)%, (\d+)%, (\d+)%\)$/)
  if (m) return `hsl(${m[1]}, ${round(m[2] * factor)}%, ${m[3]}%, ${m[4]}%)`
  return color
}

const pastel = (colors, factor) =>
  Object.fromEntries(
    Object.entries(colors).map(([key, value]) => [
      key,
      SOFTENED.includes(key) ? soften(value, factor) : value,
    ]),
  )

const vividLight = {
  colorText: "#223344",
  colorTextSoft: "#445566",
  colorTextSofter: "#556677",
  colorTextSoftest: "HSL(210, 17%, 30%, 35%)",
  colorBorder: "#223344",
  colorPopupHeader: "#BFDBFE",
  colorPlay: "#BBF7D0",
  colorPlayBorder: "#223344",
  colorHover: "hsl(220, 90%, 50%, 14%)",
  colorPressed: "hsl(220, 90%, 50%, 24%)",
  colorBackground: "#EDEDED",
  colorPage: "#DCDCDC",
  colorLink: "#0003C2",
  colorLinkHover: "#075b2d",
  colorLinkActive: "#2300ba",
  colorNeutral: "#999999",
  colorNeutralSoft: "#CDCDCD",
  colorNeutralSofter: "#DFDFDF",
  colorNeutralContrasted: "purple",
  colorCardA: "#D9D9D9",
  colorCardB: "#E7E7E7",
  colorCardC: "#F3F3F3",
  colorError: "#AF2020",
  colorSuccess: "green",
  colorHighlight: "#5f4d00",
}

const vividDark = {
  colorText: "#ECEEF2",
  colorTextSoft: "#BEC2CA",
  colorTextSofter: "#9EA3AC",
  colorTextSoftest: "HSL(220, 10%, 92%, 42%)",
  colorBorder: "#787C84",
  colorPopupHeader: "#2D4D76",
  colorPlay: "#1E4D36",
  colorPlayBorder: "#53C68C",
  colorHover: "hsl(215, 100%, 72%, 18%)",
  colorPressed: "hsl(215, 100%, 72%, 28%)",
  colorBackground: "#000000",
  colorPage: "#000000",
  colorLink: "#8CBEFF",
  colorLinkHover: "#B4D4FF",
  colorLinkActive: "#8CBEFF",
  colorNeutral: "#646870",
  colorNeutralSoft: "#323439",
  colorNeutralSofter: "#24262A",
  colorNeutralContrasted: "purple",
  colorCardA: "#1E1F23",
  colorCardB: "#121316",
  colorCardC: "#08080A",
  colorError: "#F5A0A0",
  colorSuccess: "green",
  colorHighlight: "#E2DEA3",
}

export default {
  content: ["./src/**/*.{html,js,svelte,ts}"],
  darkMode: "class",
  corePlugins: {
    preflight: true,
  },
  future: {
    hoverOnlyWhenSupported: true,
  },
  theme: {
    extend: {
      colors: {
        colorTextTag: "#223344",
        ...pastelHues,
      },
      backgroundImage: {
        hover:
          "linear-gradient(var(--colors-colorHover), var(--colors-colorHover))",
        pressed:
          "linear-gradient(var(--colors-colorPressed), var(--colors-colorPressed))",
      },
      fontFamily: {
        sans: ["var(--font-sans)"],
        mono: ["var(--font-mono)"],
      },
      fontSize: {
        'tiny': 'var(--text-tiny)',
        'xs': 'var(--text-xs)',
        'sm': 'var(--text-sm)',
        'base': '1rem',
        'lg': '1.125rem',
        'xl': '1.25rem',
        '2xl': '1.5rem',
        '3xl': '1.875rem',
        '4xl': '2.25rem',
        '5xl': '3rem',
      },
    },
    screens: {
      sm: "23.4375em",
      md: "30em",
      lg: "48em",
      xl: "61.125em",
    },
  },
  plugins: [
    require("tailwindcss-themer")({
      defaultTheme: { extend: { colors: pastel(vividLight, PASTEL_LIGHT) } },
      themes: [
        { name: "dark", extend: { colors: vividDark } },
        {
          name: "vivid",
          selectors: [":root.vivid"],
          extend: { colors: vividLight },
        },
        {
          name: "vivid-dark",
          selectors: [":root.dark.vivid"],
          extend: { colors: vividDark },
        },
        {
          name: "pastel-dark",
          selectors: [":root.dark.pastel-dark"],
          extend: { colors: pastel(vividDark, PASTEL_DARK) },
        },
      ],
    }),
  ],
}

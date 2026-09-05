export interface Palette {
  readonly name: string;
  /** Shown in the colour picker. */
  readonly label: string;
  readonly border: string;
  readonly cell: string;
  readonly free: string;
  readonly freeBorder: string;
  readonly ink: string;
  readonly soft: string;
}

/** Cards rotate through these so a table full of them is easy to tell apart. */
export const PALETTES: readonly Palette[] = [
  {
    name: "sage",
    label: "Verde",
    border: "#cfe6d0",
    cell: "#fbfdfa",
    free: "#eaf5e9",
    freeBorder: "#c3ddc6",
    ink: "#2f4a37",
    soft: "#7fa887",
  },
  {
    name: "sky",
    label: "Celeste",
    border: "#cfe0ee",
    cell: "#fafcfe",
    free: "#e7f1f9",
    freeBorder: "#c1d8ea",
    ink: "#2d4358",
    soft: "#7d9db3",
  },
  {
    name: "blush",
    label: "Rosa",
    border: "#f0d4dc",
    cell: "#fffbfc",
    free: "#fbeaef",
    freeBorder: "#eec9d4",
    ink: "#5a3542",
    soft: "#b58c9a",
  },
  {
    name: "butter",
    label: "Amarillo",
    border: "#eee0bd",
    cell: "#fffdf7",
    free: "#faf1d9",
    freeBorder: "#e8d5aa",
    ink: "#5a4a26",
    soft: "#b1996a",
  },
  {
    name: "lilac",
    label: "Lavanda",
    border: "#ddd6ec",
    cell: "#fcfbfe",
    free: "#efebf8",
    freeBorder: "#d0c6e4",
    ink: "#413458",
    soft: "#9589b0",
  },
  {
    name: "peach",
    label: "Durazno",
    border: "#f3d9c9",
    cell: "#fffcfa",
    free: "#fbebe1",
    freeBorder: "#eecdb8",
    ink: "#5e3d2b",
    soft: "#b8917a",
  },
];

/**
 * Nine colour sheets cost real money to print. In black and white the pastels
 * all collapse into the same washed grey, so this one is drawn to stay legible
 * on a monochrome printer.
 */
export const MONOCHROME: Palette = {
  name: "mono",
  label: "Sin color",
  border: "#c9c9c9",
  cell: "#fcfcfc",
  free: "#eeeeee",
  freeBorder: "#c4c4c4",
  ink: "#242424",
  soft: "#767676",
};

/** "rotate" cycles the pastels; any other value pins every card to one palette. */
export type PaletteChoice = "rotate" | string;

export const ROTATE: PaletteChoice = "rotate";

const ALL: readonly Palette[] = [...PALETTES, MONOCHROME];

export function paletteFor(cardNumber: number, choice: PaletteChoice = ROTATE): Palette {
  if (choice === ROTATE) {
    return PALETTES[(cardNumber - 1) % PALETTES.length] as Palette;
  }
  return ALL.find((palette) => palette.name === choice) ?? (PALETTES[0] as Palette);
}

/** Swatches for the picker, the rotating option first. */
export const PALETTE_CHOICES: readonly { value: PaletteChoice; label: string; preview: string }[] =
  [
    {
      value: ROTATE,
      label: "Variados",
      preview:
        "conic-gradient(" +
        PALETTES.map(
          (palette, index) =>
            palette.border +
            " " +
            (index * 360) / PALETTES.length +
            "deg " +
            ((index + 1) * 360) / PALETTES.length +
            "deg",
        ).join(", ") +
        ")",
    },
    ...ALL.map((palette) => ({
      value: palette.name,
      label: palette.label,
      preview: palette.border,
    })),
  ];

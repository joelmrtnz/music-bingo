export interface Palette {
  readonly name: string;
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
    border: "#cfe6d0",
    cell: "#fbfdfa",
    free: "#eaf5e9",
    freeBorder: "#c3ddc6",
    ink: "#2f4a37",
    soft: "#7fa887",
  },
  {
    name: "sky",
    border: "#cfe0ee",
    cell: "#fafcfe",
    free: "#e7f1f9",
    freeBorder: "#c1d8ea",
    ink: "#2d4358",
    soft: "#7d9db3",
  },
  {
    name: "blush",
    border: "#f0d4dc",
    cell: "#fffbfc",
    free: "#fbeaef",
    freeBorder: "#eec9d4",
    ink: "#5a3542",
    soft: "#b58c9a",
  },
  {
    name: "butter",
    border: "#eee0bd",
    cell: "#fffdf7",
    free: "#faf1d9",
    freeBorder: "#e8d5aa",
    ink: "#5a4a26",
    soft: "#b1996a",
  },
  {
    name: "lilac",
    border: "#ddd6ec",
    cell: "#fcfbfe",
    free: "#efebf8",
    freeBorder: "#d0c6e4",
    ink: "#413458",
    soft: "#9589b0",
  },
  {
    name: "peach",
    border: "#f3d9c9",
    cell: "#fffcfa",
    free: "#fbebe1",
    freeBorder: "#eecdb8",
    ink: "#5e3d2b",
    soft: "#b8917a",
  },
];

export const paletteFor = (cardNumber: number): Palette =>
  PALETTES[(cardNumber - 1) % PALETTES.length] as Palette;

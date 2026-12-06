/** Card looks: same colours and layout, different type and ornament. */
export type Design = "delicate" | "modern" | "classic";

export const DEFAULT_DESIGN: Design = "delicate";

/** Options for the picker, each previewed in its own headline face. */
export const DESIGN_CHOICES: readonly { value: Design; label: string; font: string }[] = [
  { value: "delicate", label: "Elegante", font: "var(--font-script), cursive" },
  { value: "modern", label: "Moderno", font: "var(--font-body), sans-serif" },
  { value: "classic", label: "Clásico", font: "var(--font-display), Georgia, serif" },
];

import { describe, expect, it } from "vitest";

import { cleanTitle } from "../titles";

describe("cleanTitle", () => {
  it.each([
    ["De Musica Ligera - Remasterizado 2007", "De Musica Ligera"],
    ["Torero - Single Version", "Torero"],
    ["Dancing Queen — Live", "Dancing Queen"],
  ])("drops the edition tail of %s", (input, expected) => {
    expect(cleanTitle(input)).toBe(expected);
  });

  it("drops a trailing qualifier only when the title is still too long", () => {
    expect(cleanTitle("Everybody (Backstreet's Back) - Radio Edit")).toBe("Everybody");
    expect(cleanTitle("Mambo No. 5 (a Little Bit of...)")).toBe("Mambo No. 5");
    expect(cleanTitle("The Ketchup Song (Asereje) [Spanish Version]")).toBe("The Ketchup Song");
  });

  it("keeps short titles whole, parentheses included", () => {
    expect(cleanTitle("Loba")).toBe("Loba");
    expect(cleanTitle("...Baby One More Time")).toBe("...Baby One More Time");
    expect(cleanTitle("Conga (Live)")).toBe("Conga (Live)");
  });

  it("keeps a long title that has nothing to trim", () => {
    expect(cleanTitle("Can't Get You out of My Head")).toBe("Can't Get You out of My Head");
    expect(cleanTitle("Total Eclipse of the Heart")).toBe("Total Eclipse of the Heart");
  });

  it("never returns an empty title", () => {
    expect(cleanTitle("(Remastered)")).toBe("(Remastered)");
    expect(cleanTitle("  Vogue  ")).toBe("Vogue");
  });
});

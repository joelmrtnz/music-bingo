/** A title longer than this stops fitting a four-column cell at a readable size. */
const TOO_LONG = 24;

/** Spotify's edition tail: "Song - Radio Edit", "Song - Remastered 2011". */
const EDITION_SUFFIX = /\s+[-–—]\s+[^-–—]*$/;

/** A trailing "(...)" or "[...]" qualifier. */
const TRAILING_QUALIFIER = /\s*[([][^()[\]]*[)\]]\s*$/;

/**
 * Trims the noise labels shipped with catalogue titles so a card shows the name
 * people actually sing. The edition tail always goes; the parenthetical only
 * goes when the title is still too long for its cell, because it is often part
 * of the real name.
 */
export function cleanTitle(raw: string): string {
  let title = raw.trim();

  const withoutEdition = title.replace(EDITION_SUFFIX, "").trim();
  if (withoutEdition.length > 0) title = withoutEdition;

  // A title can carry more than one, as in "Song (Asereje) [Spanish Version]".
  while (title.length > TOO_LONG) {
    const withoutQualifier = title.replace(TRAILING_QUALIFIER, "").trim();
    if (withoutQualifier.length === 0 || withoutQualifier === title) break;
    title = withoutQualifier;
  }

  return title;
}

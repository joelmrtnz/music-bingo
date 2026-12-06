import type { Deck } from "@/core";
import type { Design } from "@/lib/designs";
import { paletteFor, type PaletteChoice } from "@/lib/palettes";

import { BingoCard, type CardTexts } from "./BingoCard";
import styles from "./PrintSheet.module.css";

interface Props {
  readonly deck: Deck;
  readonly texts: CardTexts;
  readonly cardsPerPage: number;
  readonly palette: PaletteChoice;
  readonly design: Design;
}

function paginate<T>(items: readonly T[], perPage: number): T[][] {
  const pages: T[][] = [];
  for (let index = 0; index < items.length; index += perPage) {
    pages.push(items.slice(index, index + perPage));
  }
  return pages;
}

/**
 * The printable artefact: A4 pages sized in millimetres, so the browser's own
 * "save as PDF" produces the same sheet the screen shows.
 */
export function PrintSheet({ deck, texts, cardsPerPage, palette, design }: Props) {
  return (
    <div className={styles.sheet}>
      {paginate(deck.cards, cardsPerPage).map((cards, pageIndex) => (
        <section key={pageIndex} className={styles.page}>
          {cards.map((card, index) => (
            <div key={card.number} className={styles.slot}>
              {index > 0 ? (
                <div className={styles.cut} aria-hidden>
                  <svg
                    className={styles.scissors}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                  >
                    <circle cx="6" cy="18" r="3" />
                    <circle cx="18" cy="18" r="3" />
                    <path d="M8.1 15.9 19 4" />
                    <path d="M15.9 15.9 5 4" />
                  </svg>
                </div>
              ) : null}
              <BingoCard
                card={card}
                palette={paletteFor(card.number, palette)}
                design={design}
                texts={texts}
              />
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}

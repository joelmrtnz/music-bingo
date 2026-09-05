import type { Deck } from "@/core";
import { paletteFor } from "@/lib/palettes";

import { BingoCard, type CardTexts } from "./BingoCard";
import styles from "./PrintSheet.module.css";

interface Props {
  readonly deck: Deck;
  readonly texts: CardTexts;
  readonly cardsPerPage: number;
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
export function PrintSheet({ deck, texts, cardsPerPage }: Props) {
  return (
    <div className={styles.sheet}>
      {paginate(deck.cards, cardsPerPage).map((cards, pageIndex) => (
        <section key={pageIndex} className={styles.page}>
          {cards.map((card, index) => (
            <div key={card.number} className={styles.slot}>
              {index > 0 ? <div className={styles.cut} aria-hidden /> : null}
              <BingoCard card={card} palette={paletteFor(card.number)} texts={texts} />
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}

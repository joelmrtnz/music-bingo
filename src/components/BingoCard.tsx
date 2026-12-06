import type { Card, Song } from "@/core";
import type { Design } from "@/lib/designs";
import type { Palette } from "@/lib/palettes";

import styles from "./BingoCard.module.css";

export interface CardTexts {
  readonly headline: string;
  readonly occasion: string;
  readonly footnote: string;
}

interface Props {
  readonly card: Card;
  readonly palette: Palette;
  readonly design: Design;
  readonly texts: CardTexts;
}

/** Long titles, or a long word that can't wrap, step down a size to fit the cell at four columns. */
function titleClass(title: string): string {
  const longestWord = Math.max(...title.split(/\s+/).map((word) => word.length));
  if (title.length <= 15 && longestWord <= 10) return styles.titleLarge as string;
  if (title.length <= 24 && longestWord <= 12) return styles.titleMedium as string;
  return styles.titleSmall as string;
}

export function BingoCard({ card, palette, design, texts }: Props) {
  const style = {
    "--border": palette.border,
    "--cell": palette.cell,
    "--free": palette.free,
    "--free-border": palette.freeBorder,
    "--card-ink": palette.ink,
    "--card-soft": palette.soft,
    "--cols": card.cols,
    "--rows": card.rows,
  } as React.CSSProperties;

  return (
    <article className={styles.card} style={style} data-design={design}>
      <header className={styles.header}>
        {texts.occasion ? <p className={styles.occasion}>{texts.occasion}</p> : null}
        <h2 className={styles.headline}>{texts.headline}</h2>
        <div className={styles.rule}>
          <span aria-hidden>&#9835;</span>
        </div>
      </header>

      <div className={styles.grid}>
        {card.cells.map((cell, index) =>
          cell === null ? (
            <div key={index} className={`${styles.cell} ${styles.free}`}>
              <span className={styles.note} aria-hidden>
                &#9834;
              </span>
              <span className={styles.srOnly}>Casillero libre</span>
            </div>
          ) : (
            <div key={index} className={styles.cell}>
              <span className={`${styles.title} ${titleClass((cell as Song).title)}`}>
                {cell.title}
              </span>
              {cell.artist ? <span className={styles.artist}>{cell.artist}</span> : null}
            </div>
          ),
        )}
      </div>

      <footer className={styles.footer}>
        <span>{texts.footnote}</span>
        <span className={styles.number}>
          CARTÓN {String(card.number).padStart(2, "0")}
        </span>
      </footer>
    </article>
  );
}

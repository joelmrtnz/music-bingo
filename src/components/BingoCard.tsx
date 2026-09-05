import type { Card, Song } from "@/core";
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
  readonly texts: CardTexts;
}

/** Long titles step down a size so they still fit the cell at four columns. */
function titleClass(title: string): string {
  if (title.length <= 15) return styles.titleLarge as string;
  if (title.length <= 24) return styles.titleMedium as string;
  return styles.titleSmall as string;
}

export function BingoCard({ card, palette, texts }: Props) {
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
    <article className={styles.card} style={style}>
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

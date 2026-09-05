import styles from "./StudioHeader.module.css";

interface Props {
  readonly deckLabel: string;
}

export function StudioHeader({ deckLabel }: Props) {
  return (
    <header className={styles.header}>
      <div>
        <p className={styles.kicker}>Party stationery, generated</p>
        <h1 className={styles.title}>
          Music <span className={styles.script}>Bingo</span>
        </h1>
        <p className={styles.blurb}>
          Paste a Spotify playlist, print the cards, put the playlist on shuffle. Every deck is
          checked before it reaches the printer: no song twice on a card, and no two cards close
          enough to win together.
        </p>
      </div>
      <p className={styles.sticker}>{deckLabel}</p>
    </header>
  );
}

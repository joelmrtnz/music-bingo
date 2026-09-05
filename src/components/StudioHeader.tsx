import styles from "./StudioHeader.module.css";

interface Props {
  readonly deckLabel: string;
}

export function StudioHeader({ deckLabel }: Props) {
  return (
    <header className={styles.header}>
      <div>
        <p className={styles.kicker}>Imprenta de cumpleaños</p>
        <h1 className={styles.title}>
          Bingo <span className={styles.script}>Musical</span>
        </h1>
        <p className={styles.blurb}>
          Pegá una playlist de Spotify, imprimí los cartones y poné la playlist en aleatorio. Cada
          mazo se verifica antes de llegar a la impresora: ninguna canción repetida en un cartón, y
          ningún par de cartones tan parecido como para cantar bingo al mismo tiempo.
        </p>
      </div>
      <p className={styles.sticker}>{deckLabel}</p>
    </header>
  );
}

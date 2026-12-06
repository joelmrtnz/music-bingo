import type { GameLength as Length } from "@/core";

import styles from "./GameLength.module.css";

/** A song is played for this long before moving on, as a host usually does. */
const SECONDS_PER_SONG = 40;

const minutes = (songs: number) => Math.max(1, Math.round((songs * SECONDS_PER_SONG) / 60));

interface Props {
  readonly length: Length;
}

export function GameLength({ length }: Props) {
  return (
    <section className={styles.panel} aria-label="Cuánto dura el juego">
      <h2 className={styles.title}>¿Cuánto durará el juego? (aprox)</h2>
      <dl className={styles.stats}>
        <div className={styles.stat}>
          <dt>Primera línea</dt>
          <dd>
            <strong>{minutes(length.firstLine)} min</strong>
            <span>{length.firstLine} canciones</span>
          </dd>
        </div>
        <div className={styles.stat}>
          <dt>Bingo</dt>
          <dd>
            <strong>{minutes(length.fullCard)} min</strong>
            <span>{length.fullCard} canciones</span>
          </dd>
        </div>
      </dl>
      <p className={styles.note}>Calculado a {SECONDS_PER_SONG} segundos por canción.</p>
    </section>
  );
}

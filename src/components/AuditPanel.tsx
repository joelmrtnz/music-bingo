import type { DeckAudit } from "@/lib/audit";

import styles from "./AuditPanel.module.css";

interface Props {
  readonly audit: DeckAudit;
  readonly minDifferent: number;
  readonly songsPerCard: number;
}

interface Check {
  readonly label: string;
  readonly detail: string;
  readonly failed: boolean;
}

export function AuditPanel({ audit, minDifferent, songsPerCard }: Props) {
  const broke = (code: string) => audit.issues.some((issue) => issue.code === code);

  const checks: Check[] = [
    {
      label: "Ninguna canción se repite en un cartón",
      detail: songsPerCard + " canciones distintas por cartón",
      failed: broke("DUPLICATE_SONG_IN_CARD") || broke("WRONG_SONG_COUNT"),
    },
    {
      label: "Cada fila tiene exactamente un casillero libre",
      detail: "ninguna fila es más fácil que las otras",
      failed: broke("ROW_FREE_CELL_COUNT"),
    },
    {
      label: "Los libres nunca quedan en una sola columna",
      detail: "repartidos por el tablero",
      failed: broke("FREE_CELLS_IN_ONE_COLUMN"),
    },
    {
      label: "No hay dos cartones iguales",
      detail: audit.pairs + " pares comparados",
      failed: broke("IDENTICAL_CARDS"),
    },
    {
      label: "Dos cartones difieren en al menos " + minDifferent + " canciones",
      detail: "el par más parecido difiere en " + audit.minDifferent,
      failed: broke("CARDS_TOO_SIMILAR"),
    },
    {
      label: "La playlist se reparte pareja",
      detail:
        audit.songsUsed + " de " + audit.songsAvailable + " canciones usadas, entre " +
        audit.leastUsed + " y " + audit.mostUsed + " veces cada una",
      failed: false,
    },
  ];

  const failures = checks.filter((check) => check.failed).length;

  return (
    <aside className={styles.panel} aria-live="polite">
      <header className={styles.header}>
        <h2 className={styles.title}>Auditoría</h2>
        <span className={failures === 0 ? styles.stampPass : styles.stampFail}>
          {failures === 0 ? "Todo en regla" : failures + " con error"}
        </span>
      </header>

      <ul className={styles.list}>
        {checks.map((check) => (
          <li key={check.label} className={check.failed ? styles.itemFail : styles.item}>
            <span className={styles.mark} aria-hidden>
              {check.failed ? "×" : "✓"}
            </span>
            <span>
              <span className={styles.label}>{check.label}</span>
              <span className={styles.detail}>{check.detail}</span>
            </span>
          </li>
        ))}
      </ul>

      {audit.issues.length > 0 ? (
        <ul className={styles.issues}>
          {audit.issues.slice(0, 6).map((issue, index) => (
            <li key={index}>{issue.message}</li>
          ))}
        </ul>
      ) : null}
    </aside>
  );
}

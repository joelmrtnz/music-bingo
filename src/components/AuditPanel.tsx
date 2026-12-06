import type { DeckAudit } from "@/lib/audit";

import styles from "./AuditPanel.module.css";

interface Props {
  readonly audit: DeckAudit;
  readonly songsPerCard: number;
}

interface Check {
  readonly label: string;
  readonly detail: string;
  readonly failed: boolean;
  readonly pair?: boolean;
}

export function AuditPanel({ audit, songsPerCard }: Props) {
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
      detail: audit.pairs + (audit.pairs === 1 ? " par comparado" : " pares comparados"),
      failed: broke("IDENTICAL_CARDS"),
      pair: true,
    },
    {
      label: "Los cartones son lo más distintos posible",
      detail:
        "el par más parecido difiere en " + audit.minDifferent + " de " + songsPerCard +
        " canciones",
      failed: broke("CARDS_TOO_SIMILAR"),
      pair: true,
    },
    {
      label: "La playlist se reparte pareja",
      detail:
        audit.songsUsed + " de " + audit.songsAvailable + " canciones usadas, " +
        (audit.leastUsed === audit.mostUsed
          ? audit.mostUsed + (audit.mostUsed === 1 ? " vez" : " veces")
          : "entre " + audit.leastUsed + " y " + audit.mostUsed + " veces") +
        " cada una",
      failed: false,
    },
  ];
  // A single card has no pair to compare, so the two pair checks would say nothing.
  const shown = audit.pairs === 0 ? checks.filter((check) => !check.pair) : checks;

  return (
    <aside className={styles.panel} aria-live="polite">
      <header className={styles.header}>
        <h2 className={styles.title}>Condiciones</h2>
      </header>

      <ul className={styles.list}>
        {shown.map((check) => (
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

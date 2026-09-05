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
      label: "No song appears twice on a card",
      detail: songsPerCard + " distinct songs per card",
      failed: broke("DUPLICATE_SONG_IN_CARD") || broke("WRONG_SONG_COUNT"),
    },
    {
      label: "Every row has exactly one free cell",
      detail: "no row is easier than the rest",
      failed: broke("ROW_FREE_CELL_COUNT"),
    },
    {
      label: "Free cells are never stacked in one column",
      detail: "spread across the board",
      failed: broke("FREE_CELLS_IN_ONE_COLUMN"),
    },
    {
      label: "No two cards are identical",
      detail: audit.pairs + " pairs compared",
      failed: broke("IDENTICAL_CARDS"),
    },
    {
      label: "Any two cards differ by at least " + minDifferent + " songs",
      detail: "worst pair differs by " + audit.minDifferent,
      failed: broke("CARDS_TOO_SIMILAR"),
    },
    {
      label: "The playlist is spread evenly",
      detail:
        audit.songsUsed + " of " + audit.songsAvailable + " songs used, " +
        audit.leastUsed + " to " + audit.mostUsed + " times each",
      failed: false,
    },
  ];

  const failures = checks.filter((check) => check.failed).length;

  return (
    <aside className={styles.panel} aria-live="polite">
      <header className={styles.header}>
        <h2 className={styles.title}>Audit</h2>
        <span className={failures === 0 ? styles.stampPass : styles.stampFail}>
          {failures === 0 ? "All rules pass" : failures + " failed"}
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

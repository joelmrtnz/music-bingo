"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { generateDeck, type Deck, type Song } from "@/core";
import { auditDeck } from "@/lib/audit";
import { describeError } from "@/lib/messages";
import { SAMPLE_PLAYLIST } from "@/lib/sample";
import { ROTATE } from "@/lib/palettes";
import { parseSongList } from "@/lib/spotify";

import { AuditPanel } from "./AuditPanel";
import { ControlPanel, type PanelState } from "./ControlPanel";
import { PrintSheet } from "./PrintSheet";
import { StudioHeader } from "./StudioHeader";
import styles from "./Studio.module.css";

const MM_TO_PX = 96 / 25.4;
const PAGE_WIDTH = 210 * MM_TO_PX;
const PAGE_HEIGHT = 297 * MM_TO_PX;
const PAGE_GAP = 24;

const INITIAL: PanelState = {
  mode: "spotify",
  url: "",
  manual: "",
  size: "medium",
  customShape: false,
  rows: 3,
  cols: 4,
  cards: 18,
  minDifferent: 3,
  palette: ROTATE,
  headline: "Bingo Musical",
  occasion: "",
  footnote: "Tachá la canción cuando suene",
};

export function Studio() {
  const [panel, setPanel] = useState<PanelState>(INITIAL);
  const [loaded, setLoaded] = useState<{ name: string; songs: Song[] } | null>(SAMPLE_PLAYLIST);
  const [deck, setDeck] = useState<Deck | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [scale, setScale] = useState(1);
  const preview = useRef<HTMLElement>(null);

  const songs = useMemo(
    () => (panel.mode === "spotify" ? (loaded?.songs ?? []) : parseSongList(panel.manual)),
    [panel.mode, panel.manual, loaded],
  );

  const cardsPerPage = deck && deck.rows * deck.cols >= 16 ? 1 : 2;
  const pageCount = deck ? Math.ceil(deck.cards.length / cardsPerPage) : 0;
  const audit = useMemo(
    () => (deck ? auditDeck(deck, songs.length, panel.minDifferent) : null),
    [deck, songs.length, panel.minDifferent],
  );

  // First paint starts from the sample playlist so the studio is never empty.
  // Deck generation reads the CSPRNG, so it has to happen on the client only.
  const seeded = useRef(false);
  useEffect(() => {
    if (seeded.current) return;
    seeded.current = true;
    generate();
  });

  useEffect(() => {
    const element = preview.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setScale(Math.min(1, entry.contentRect.width / PAGE_WIDTH));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const update = <K extends keyof PanelState>(field: K, value: PanelState[K]) => {
    setPanel((current) => ({ ...current, [field]: value }));
    if (field === "mode") setError(null);
  };

  const loadPlaylist = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/playlist", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url: panel.url }),
      });
      const payload: unknown = await response.json();
      if (!response.ok) {
        const message =
          typeof payload === "object" && payload !== null && "error" in payload
            ? String((payload as { error: unknown }).error)
            : "No se pudo leer esa playlist.";
        throw new Error(message);
      }
      const playlist = payload as { name: string; songs: Song[] };
      setLoaded({ name: playlist.name, songs: playlist.songs });
      setDeck(null);
    } catch (cause) {
      setLoaded(null);
      setError(cause instanceof Error ? cause.message : "No se pudo leer esa playlist.");
    } finally {
      setLoading(false);
    }
  };

  const generate = () => {
    setError(null);
    try {
      setDeck(
        generateDeck({
          songs,
          cards: panel.cards,
          size: panel.size,
          ...(panel.customShape ? { rows: panel.rows, cols: panel.cols } : {}),
          minDifferentSongs: panel.minDifferent,
        }),
      );
    } catch (cause) {
      setDeck(null);
      setError(describeError(cause, "No se pudo armar el mazo."));
    }
  };

  const deckLabel = deck
    ? deck.cards.length + " cartones · " + pageCount + " hojas listas"
    : "Sin cartones todavía";

  return (
    <div className={styles.app}>
      <StudioHeader deckLabel={deckLabel} />

      <div className={styles.body}>
        <aside className={styles.sidebar}>
          <ControlPanel
            state={panel}
            onChange={update}
            onLoadPlaylist={loadPlaylist}
            onGenerate={generate}
            onPrint={() => window.print()}
            loading={loading}
            songCount={songs.length}
            playlistName={panel.mode === "spotify" ? (loaded?.name ?? null) : null}
            error={error}
            canPrint={deck !== null}
          />
        </aside>

        <main className={styles.preview} ref={preview}>
          <div className={styles.column} style={{ width: PAGE_WIDTH * scale }}>
            {deck && audit ? (
              <AuditPanel
                audit={audit}
                minDifferent={panel.minDifferent}
                songsPerCard={deck.songsPerCard}
              />
            ) : null}
            {deck ? (
              <div
                className={styles.scaler}
                style={{
                  transform: "scale(" + scale + ")",
                  height:
                    (pageCount * PAGE_HEIGHT + Math.max(0, pageCount - 1) * PAGE_GAP) * scale,
                }}
              >
                <PrintSheet
                  deck={deck}
                  cardsPerPage={cardsPerPage}
                  palette={panel.palette}
                  texts={{
                    headline: panel.headline,
                    occasion: panel.occasion,
                    footnote: panel.footnote,
                  }}
                />
              </div>
            ) : (
              <p className={styles.empty}>
                Cargá una playlist y tocá <strong>Generar cartones</strong>. La hoja para imprimir
                aparece acá, igual a como va a salir en papel.
              </p>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

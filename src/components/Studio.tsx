"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import {
  BingoError,
  generateDeck,
  songKey,
  simulateGame,
  type Deck,
  type GameLength as Length,
  type Song,
} from "@/core";
import { auditDeck } from "@/lib/audit";
import { cardsLimitNotice, describeError } from "@/lib/messages";
import { DEFAULT_DESIGN } from "@/lib/designs";
import { ROTATE } from "@/lib/palettes";
import { EMBED_TRACK_LIMIT, isLoadableLink, parseSongList } from "@/lib/spotify";

import { AuditPanel } from "./AuditPanel";
import { ControlPanel, MAX_CARDS, type PanelState } from "./ControlPanel";
import { GameLength } from "./GameLength";
import { PrintSheet } from "./PrintSheet";
import { StudioHeader } from "./StudioHeader";
import styles from "./Studio.module.css";

const MM_TO_PX = 96 / 25.4;
const PAGE_WIDTH = 210 * MM_TO_PX;
const PAGE_HEIGHT = 297 * MM_TO_PX;
const PAGE_GAP = 24;
/** A short search is enough to tell how many cards a playlist supports. */
const ESTIMATE_CANDIDATES = 500;
const ESTIMATE_DELAY_MS = 400;
/** Waits out typing in the list or the card count before rebuilding the deck. */
const REBUILD_DELAY_MS = 350;

const INITIAL: PanelState = {
  mode: "spotify",
  url: "",
  manual: "",
  size: "medium",
  customShape: false,
  rows: 3,
  cols: 4,
  cards: 18,
  palette: ROTATE,
  design: DEFAULT_DESIGN,
  headline: "Bingo Musical",
  occasion: "",
  footnote: "Tachá la canción cuando suene",
};

export function Studio() {
  const [panel, setPanel] = useState<PanelState>(INITIAL);
  const [loaded, setLoaded] = useState<{ name: string; songs: Song[] } | null>(null);
  const [deck, setDeck] = useState<Deck | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [deckError, setDeckError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [gameLength, setGameLength] = useState<Length | null>(null);
  const [maxCards, setMaxCards] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [scale, setScale] = useState(1);
  const preview = useRef<HTMLElement>(null);
  const sheet = useRef<HTMLDivElement>(null);

  const songs = useMemo(
    () => (panel.mode === "spotify" ? (loaded?.songs ?? []) : parseSongList(panel.manual)),
    [panel.mode, panel.manual, loaded],
  );

  // Albums repeat a song as remaster, demo and live takes; the cards count each song once.
  const uniqueSongs = useMemo(() => new Set(songs.map(songKey)).size, [songs]);

  const cardsPerPage = deck && deck.rows * deck.cols >= 16 ? 1 : 2;
  const pageCount = deck ? Math.ceil(deck.cards.length / cardsPerPage) : 0;
  const audit = useMemo(
    () => (deck ? auditDeck(deck, songs.length - deck.duplicatesRemoved) : null),
    [deck, songs.length],
  );

  const shape = useMemo(
    () => (panel.customShape ? { rows: panel.rows, cols: panel.cols } : {}),
    [panel.customShape, panel.rows, panel.cols],
  );

  // Re-estimate when the songs or the board change; the delay waits out typing in the list.
  useEffect(() => {
    setMaxCards(null);
    if (songs.length === 0) return;
    const timer = setTimeout(() => {
      try {
        const fitted = generateDeck({
          songs,
          cards: MAX_CARDS,
          size: panel.size,
          fitCards: true,
          candidatesPerCard: ESTIMATE_CANDIDATES,
          ...shape,
        });
        setMaxCards(fitted.cards.length);
      } catch (cause) {
        // Zero says "not even one card"; any other refusal is the board's, not the playlist's.
        setMaxCards(cause instanceof BingoError && cause.code === "NOT_ENOUGH_SONGS" ? 0 : null);
      }
    }, ESTIMATE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [songs, panel.size, shape]);

  const cards = Math.min(MAX_CARDS, Math.max(1, panel.cards || 1));
  // The deck follows the songs and the board, so there is no stale deck to regenerate by hand.
  useEffect(() => {
    if (songs.length === 0) {
      setDeck(null);
      setDeckError(null);
      setNotice(null);
      setGameLength(null);
      return;
    }
    setGenerating(true);
    const timer = setTimeout(() => {
      buildDeck(songs, cards);
      setGenerating(false);
    }, REBUILD_DELAY_MS);
    return () => clearTimeout(timer);
  }, [songs, cards, panel.size, shape]);

  // A pasted link loads right away; Enter retries anything else.
  const requestedUrl = useRef("");
  useEffect(() => {
    const url = panel.url.trim();
    if (url === requestedUrl.current || !isLoadableLink(url)) return;
    requestedUrl.current = url;
    void loadPlaylist();
  }, [panel.url]);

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
    if (field === "mode") {
      setLoadError(null);
      setDeckError(null);
    }
  };

  const loadPlaylist = async () => {
    setLoading(true);
    setLoadError(null);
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
    } catch (cause) {
      setLoaded(null);
      setDeck(null);
      setDeckError(null);
      setNotice(null);
      setGameLength(null);
      setLoadError(cause instanceof Error ? cause.message : "No se pudo leer esa playlist.");
    } finally {
      setLoading(false);
    }
  };

  const buildDeck = (source: readonly Song[], cards: number) => {
    setDeckError(null);
    setNotice(null);
    setGameLength(null);
    try {
      const next = generateDeck({
        songs: source,
        cards,
        size: panel.size,
        fitCards: true,
        ...shape,
      });
      setDeck(next);
      setGameLength(simulateGame(next, source));
      if (next.cards.length < cards) {
        setNotice(cardsLimitNotice(source.length - next.duplicatesRemoved, next.cards.length));
      }
    } catch (cause) {
      setDeck(null);
      setDeckError(describeError(cause, "No se pudo armar el mazo."));
    }
  };

  const deckLabel = deck
    ? deck.cards.length + (deck.cards.length === 1 ? " cartón · " : " cartones · ") +
      pageCount + (pageCount === 1 ? " hoja lista" : " hojas listas")
    : null;

  return (
    <div className={styles.app}>
      <StudioHeader deckLabel={deckLabel} />

      <div className={styles.body}>
        <aside className={styles.sidebar}>
          <ControlPanel
            state={panel}
            onChange={update}
            onLoadPlaylist={loadPlaylist}
            onShowCards={() => sheet.current?.scrollIntoView({ behavior: "smooth" })}
            deckSize={deck?.cards.length ?? 0}
            onPrint={() => window.print()}
            loading={loading}
            generating={generating}
            songCount={uniqueSongs}
            truncated={panel.mode === "spotify" && songs.length >= EMBED_TRACK_LIMIT}
            maxCards={maxCards}
            playlistName={panel.mode === "spotify" ? (loaded?.name ?? null) : null}
            error={loadError}
            canPrint={deck !== null}
          />
        </aside>

        <main className={styles.preview} ref={preview}>
          <div className={styles.column} style={{ width: PAGE_WIDTH * scale }}>
            {notice ? (
              <p className={styles.notice} role="status">
                {notice}
              </p>
            ) : null}
            {gameLength ? <GameLength length={gameLength} /> : null}
            {deck && audit ? (
              <AuditPanel audit={audit} songsPerCard={deck.songsPerCard} />
            ) : null}
            {deck ? (
              <div
                ref={sheet}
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
                  design={panel.design}
                  texts={{
                    headline: panel.headline,
                    occasion: panel.occasion,
                    footnote: panel.footnote,
                  }}
                />
              </div>
            ) : (
              <p
                className={deckError ? styles.emptyError : styles.empty}
                role={deckError ? "alert" : undefined}
              >
                <span>
                  {deckError ??
                    "Pegá el link de una playlist o un álbum. Los cartones aparecen acá, igual a como van a salir en papel."}
                </span>
              </p>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

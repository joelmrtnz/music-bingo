"use client";

import type { BoardSize } from "@/core";
import { DESIGN_CHOICES, type Design } from "@/lib/designs";
import { PALETTE_CHOICES, type PaletteChoice } from "@/lib/palettes";
import { EMBED_TRACK_LIMIT } from "@/lib/spotify";

import styles from "./ControlPanel.module.css";

export type SourceMode = "spotify" | "manual";

export interface PanelState {
  readonly mode: SourceMode;
  readonly url: string;
  readonly manual: string;
  readonly size: BoardSize;
  readonly customShape: boolean;
  readonly rows: number;
  readonly cols: number;
  readonly cards: number;
  readonly palette: PaletteChoice;
  readonly design: Design;
  readonly headline: string;
  readonly occasion: string;
  readonly footnote: string;
}

interface Props {
  readonly state: PanelState;
  readonly onChange: <K extends keyof PanelState>(field: K, value: PanelState[K]) => void;
  readonly onLoadPlaylist: () => void;
  readonly onShowCards: () => void;
  readonly onPrint: () => void;
  readonly loading: boolean;
  readonly generating: boolean;
  readonly deckSize: number;
  readonly songCount: number;
  /** Spotify returned as many tracks as it ever does, so the list may be cut short. */
  readonly truncated: boolean;
  /** Cards this playlist supports on the chosen board, once estimated. */
  readonly maxCards: number | null;
  readonly playlistName: string | null;
  readonly error: string | null;
  readonly canPrint: boolean;
}

export const MAX_CARDS = 60;
const MAX_SIDE = 8;

/** Snaps a typed number into range once the field is left; an emptied field reads as 0. */
const within = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, Math.round(value) || min));

const SIZES: readonly { value: BoardSize; label: string; hint: string }[] = [
  { value: "small", label: "Chico", hint: "6 canciones" },
  { value: "medium", label: "Mediano", hint: "9 canciones" },
  { value: "large", label: "Grande", hint: "16 canciones" },
];

export function ControlPanel({
  state,
  onChange,
  onLoadPlaylist,
  onShowCards,
  onPrint,
  loading,
  generating,
  deckSize,
  songCount,
  truncated,
  maxCards,
  playlistName,
  error,
  canPrint,
}: Props) {
  return (
    <form className={styles.panel} onSubmit={(event) => event.preventDefault()}>
      <fieldset className={styles.group}>
        <legend className={styles.legend}>
          <span className={styles.step}>1</span>
          Elegí las canciones
        </legend>

        <div className={styles.tabs} role="tablist" aria-label="Origen de las canciones">
          <button
            type="button"
            role="tab"
            aria-selected={state.mode === "spotify"}
            className={state.mode === "spotify" ? styles.tabActive : styles.tab}
            onClick={() => onChange("mode", "spotify")}
          >
            Link de Spotify
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={state.mode === "manual"}
            className={state.mode === "manual" ? styles.tabActive : styles.tab}
            onClick={() => onChange("mode", "manual")}
          >
            Lista propia
          </button>
        </div>

        {state.mode === "spotify" ? (
          <input
            className={styles.input}
            type="url"
            inputMode="url"
            autoCapitalize="none"
            autoCorrect="off"
            placeholder="Pegá el link de Spotify"
            aria-label="Link de la playlist o el álbum de Spotify"
            value={state.url}
            onChange={(event) => onChange("url", event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !loading && state.url.trim().length > 0) {
                onLoadPlaylist();
              }
            }}
            enterKeyHint="go"
          />
        ) : (
          <textarea
            className={styles.textarea}
            rows={7}
            aria-label="Lista de canciones"
            placeholder={"Vogue - Madonna\nSeptember - Earth, Wind & Fire"}
            value={state.manual}
            onChange={(event) => onChange("manual", event.target.value)}
          />
        )}

        {loading ? <p className={styles.hint}>Buscando las canciones…</p> : null}
        {error ? <p className={styles.error}>{error}</p> : null}
        {songCount > 0 ? (
          <p className={styles.ticket}>
            <strong>{playlistName ?? "Tu lista"}</strong>
            <span>{songCount} canciones</span>
          </p>
        ) : null}
        {truncated ? (
          <p className={styles.hint}>
            Spotify comparte hasta {EMBED_TRACK_LIMIT} canciones por link.
          </p>
        ) : null}
      </fieldset>

      <fieldset className={styles.group}>
        <legend className={styles.legend}>
          <span className={styles.step}>2</span>
          Elegí el tablero
        </legend>

        <div className={styles.options}>
          {SIZES.map((size) => (
            <button
              key={size.value}
              type="button"
              className={
                state.size === size.value && !state.customShape ? styles.optionActive : styles.option
              }
              onClick={() => {
                onChange("size", size.value);
                onChange("customShape", false);
              }}
            >
              <span className={styles.optionLabel}>{size.label}</span>
              <span className={styles.optionHint}>{size.hint}</span>
            </button>
          ))}
        </div>

        <label className={styles.checkbox}>
          <input
            type="checkbox"
            checked={state.customShape}
            onChange={(event) => onChange("customShape", event.target.checked)}
          />
          Tablero a medida
        </label>

        {state.customShape ? (
          <div className={styles.pair}>
            <label className={styles.field}>
              <span>Filas</span>
              <input
                className={styles.input}
                type="number"
                inputMode="numeric"
                min={1}
                max={MAX_SIDE}
                value={state.rows}
                onChange={(event) => onChange("rows", Number(event.target.value))}
                onBlur={() => onChange("rows", within(state.rows, 1, MAX_SIDE))}
              />
            </label>
            <label className={styles.field}>
              <span>Columnas</span>
              <input
                className={styles.input}
                type="number"
                inputMode="numeric"
                min={2}
                max={MAX_SIDE}
                value={state.cols}
                onChange={(event) => onChange("cols", Number(event.target.value))}
                onBlur={() => onChange("cols", within(state.cols, 2, MAX_SIDE))}
              />
            </label>
          </div>
        ) : null}

        <div className={styles.pair}>
          <label className={`${styles.field} ${styles.half}`}>
            <span>Cartones</span>
            <input
              className={styles.input}
              type="number"
              inputMode="numeric"
              min={1}
              max={MAX_CARDS}
              value={state.cards}
              onChange={(event) => onChange("cards", Number(event.target.value))}
              onBlur={() => onChange("cards", within(state.cards, 1, MAX_CARDS))}
            />
          </label>
        </div>
        {maxCards !== null ? (
          <p className={state.cards > maxCards ? styles.hintOver : styles.hint}>
            {maxCards === 0
              ? "Tu lista no alcanza para este tablero."
              : maxCards === 1
                ? "Con la cantidad de canciones de esa playlist podés armar 1 solo cartón."
                : "Con la cantidad de canciones de esa playlist podés armar hasta " +
                  maxCards +
                  " cartones distintos."}
          </p>
        ) : null}
      </fieldset>

      <fieldset className={styles.group}>
        <legend className={styles.legend}>
          <span className={styles.step}>3</span>
          Diseñá el cartón
        </legend>

        <div className={styles.options} role="radiogroup" aria-label="Estilo de los cartones">
          {DESIGN_CHOICES.map((choice) => (
            <button
              key={choice.value}
              type="button"
              role="radio"
              aria-checked={state.design === choice.value}
              className={state.design === choice.value ? styles.optionActive : styles.option}
              onClick={() => onChange("design", choice.value)}
            >
              <span className={styles.designSample} style={{ fontFamily: choice.font }}>
                Bingo
              </span>
              <span className={styles.optionHint}>{choice.label}</span>
            </button>
          ))}
        </div>

        <div className={styles.swatches} role="radiogroup" aria-label="Color de los cartones">
          {PALETTE_CHOICES.map((choice) => (
            <button
              key={String(choice.value)}
              type="button"
              role="radio"
              aria-checked={state.palette === choice.value}
              aria-label={choice.label}
              title={choice.label}
              className={state.palette === choice.value ? styles.swatchActive : styles.swatch}
              style={{ background: choice.preview }}
              onClick={() => onChange("palette", choice.value)}
            />
          ))}
        </div>

        <div className={styles.pair}>
          <label className={styles.field}>
            <span>Ocasión</span>
            <input
              className={styles.input}
              value={state.occasion}
              onChange={(event) => onChange("occasion", event.target.value)}
            />
          </label>
          <label className={styles.field}>
            <span>Título</span>
            <input
              className={styles.input}
              value={state.headline}
              onChange={(event) => onChange("headline", event.target.value)}
            />
          </label>
        </div>
        <label className={styles.field}>
          <span>Pie</span>
          <input
            className={styles.input}
            value={state.footnote}
            onChange={(event) => onChange("footnote", event.target.value)}
          />
        </label>
      </fieldset>

      <div className={styles.actions}>
        <button
          type="button"
          className={styles.showCards}
          onClick={onShowCards}
          disabled={deckSize === 0 || generating}
        >
          {generating
            ? "Armando cartones…"
            : deckSize === 0
              ? "Ver cartones"
              : deckSize === 1
                ? "Ver el cartón"
                : "Ver los " + deckSize + " cartones"}
        </button>
        <button
          type="button"
          className={styles.print}
          onClick={onPrint}
          disabled={!canPrint || generating}
        >
          Imprimir
        </button>
      </div>
    </form>
  );
}

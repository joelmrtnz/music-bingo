"use client";

import type { BoardSize } from "@/core";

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
  readonly minDifferent: number;
  readonly headline: string;
  readonly occasion: string;
  readonly footnote: string;
}

interface Props {
  readonly state: PanelState;
  readonly onChange: <K extends keyof PanelState>(field: K, value: PanelState[K]) => void;
  readonly onLoadPlaylist: () => void;
  readonly onGenerate: () => void;
  readonly onPrint: () => void;
  readonly loading: boolean;
  readonly songCount: number;
  readonly playlistName: string | null;
  readonly error: string | null;
  readonly canPrint: boolean;
}

const SIZES: readonly { value: BoardSize; label: string; hint: string }[] = [
  { value: "small", label: "Small", hint: "3 x 3 - 6 songs" },
  { value: "medium", label: "Medium", hint: "3 x 4 - 9 songs" },
  { value: "large", label: "Large", hint: "4 x 5 - 16 songs" },
];

export function ControlPanel({
  state,
  onChange,
  onLoadPlaylist,
  onGenerate,
  onPrint,
  loading,
  songCount,
  playlistName,
  error,
  canPrint,
}: Props) {
  return (
    <form className={styles.panel} onSubmit={(event) => event.preventDefault()}>
      <fieldset className={styles.group}>
        <legend className={styles.legend}>01 - Songs</legend>

        <div className={styles.tabs} role="tablist" aria-label="Song source">
          <button
            type="button"
            role="tab"
            aria-selected={state.mode === "spotify"}
            className={state.mode === "spotify" ? styles.tabActive : styles.tab}
            onClick={() => onChange("mode", "spotify")}
          >
            Spotify link
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={state.mode === "manual"}
            className={state.mode === "manual" ? styles.tabActive : styles.tab}
            onClick={() => onChange("mode", "manual")}
          >
            Own list
          </button>
        </div>

        {state.mode === "spotify" ? (
          <div className={styles.row}>
            <input
              className={styles.input}
              type="url"
              inputMode="url"
              placeholder="https://open.spotify.com/playlist/..."
              aria-label="Spotify playlist link"
              value={state.url}
              onChange={(event) => onChange("url", event.target.value)}
            />
            <button
              type="button"
              className={styles.secondary}
              onClick={onLoadPlaylist}
              disabled={loading || state.url.trim().length === 0}
            >
              {loading ? "Loading" : "Load"}
            </button>
          </div>
        ) : (
          <textarea
            className={styles.textarea}
            rows={7}
            aria-label="Song list"
            placeholder={"Vogue - Madonna\nSeptember - Earth, Wind & Fire"}
            value={state.manual}
            onChange={(event) => onChange("manual", event.target.value)}
          />
        )}

        {error ? <p className={styles.error}>{error}</p> : null}
        {songCount > 0 ? (
          <p className={styles.ticket}>
            <strong>{playlistName ?? "Your list"}</strong>
            <span>{songCount} songs</span>
          </p>
        ) : null}
      </fieldset>

      <fieldset className={styles.group}>
        <legend className={styles.legend}>02 - Board</legend>

        <div className={styles.sizes}>
          {SIZES.map((size) => (
            <button
              key={size.value}
              type="button"
              className={
                state.size === size.value && !state.customShape ? styles.sizeActive : styles.size
              }
              onClick={() => {
                onChange("size", size.value);
                onChange("customShape", false);
              }}
            >
              <span className={styles.sizeLabel}>{size.label}</span>
              <span className={styles.sizeHint}>{size.hint}</span>
            </button>
          ))}
        </div>

        <label className={styles.checkbox}>
          <input
            type="checkbox"
            checked={state.customShape}
            onChange={(event) => onChange("customShape", event.target.checked)}
          />
          Custom grid
        </label>

        {state.customShape ? (
          <div className={styles.pair}>
            <label className={styles.field}>
              <span>Rows</span>
              <input
                className={styles.input}
                type="number"
                min={1}
                max={8}
                value={state.rows}
                onChange={(event) => onChange("rows", Number(event.target.value))}
              />
            </label>
            <label className={styles.field}>
              <span>Columns</span>
              <input
                className={styles.input}
                type="number"
                min={2}
                max={8}
                value={state.cols}
                onChange={(event) => onChange("cols", Number(event.target.value))}
              />
            </label>
          </div>
        ) : null}

        <div className={styles.pair}>
          <label className={styles.field}>
            <span>Cards</span>
            <input
              className={styles.input}
              type="number"
              min={1}
              max={60}
              value={state.cards}
              onChange={(event) => onChange("cards", Number(event.target.value))}
            />
          </label>
          <label className={styles.field}>
            <span>Different songs per pair</span>
            <input
              className={styles.input}
              type="number"
              min={1}
              max={12}
              value={state.minDifferent}
              onChange={(event) => onChange("minDifferent", Number(event.target.value))}
            />
          </label>
        </div>
      </fieldset>

      <fieldset className={styles.group}>
        <legend className={styles.legend}>03 - Wording</legend>

        <label className={styles.field}>
          <span>Occasion</span>
          <input
            className={styles.input}
            value={state.occasion}
            onChange={(event) => onChange("occasion", event.target.value)}
          />
        </label>
        <label className={styles.field}>
          <span>Headline</span>
          <input
            className={styles.input}
            value={state.headline}
            onChange={(event) => onChange("headline", event.target.value)}
          />
        </label>
        <label className={styles.field}>
          <span>Footnote</span>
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
          className={styles.primary}
          onClick={onGenerate}
          disabled={songCount === 0}
        >
          Generate deck
        </button>
        <button type="button" className={styles.secondary} onClick={onPrint} disabled={!canPrint}>
          Print / Save PDF
        </button>
      </div>
    </form>
  );
}

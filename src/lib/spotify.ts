import type { Song } from "@/core";

import { cleanTitle } from "./titles";

export interface Playlist {
  readonly id: string;
  readonly name: string;
  readonly owner: string;
  readonly songs: Song[];
}

export type PlaylistErrorCode = "INVALID_URL" | "NOT_FOUND" | "UNPARSABLE" | "EMPTY";

export class PlaylistError extends Error {
  constructor(
    readonly code: PlaylistErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "PlaylistError";
  }
}

const ID = "([A-Za-z0-9]{22})";
const PATTERNS = [
  new RegExp("spotify\\.com/(?:intl-[a-z]{2}/)?playlist/" + ID),
  new RegExp("^spotify:playlist:" + ID + "$"),
  new RegExp("^" + ID + "$"),
];

/** Accepts a share link, a spotify: URI, or a bare playlist id. */
export function extractPlaylistId(input: string): string {
  const value = input.trim();
  for (const pattern of PATTERNS) {
    const match = pattern.exec(value);
    if (match?.[1]) return match[1];
  }
  throw new PlaylistError("INVALID_URL", "Ese link no parece ser de una playlist de Spotify.");
}

interface EmbedTrack {
  readonly title?: string;
  readonly subtitle?: string;
}

interface EmbedPayload {
  readonly props?: {
    readonly pageProps?: {
      readonly state?: {
        readonly data?: {
          readonly entity?: {
            readonly name?: string;
            readonly subtitle?: string;
            readonly trackList?: readonly EmbedTrack[];
          };
        };
      };
    };
  };
}

/**
 * Reads the playlist out of the public embed page, which ships its data as a
 * __NEXT_DATA__ JSON blob. No API key, no OAuth, public playlists only.
 */
export function parsePlaylistPage(html: string, id: string): Playlist {
  const match = /<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/.exec(
    html,
  );
  if (!match?.[1]) {
    throw new PlaylistError("UNPARSABLE", "Spotify no devolvió una página de playlist que se pueda leer.");
  }

  let payload: EmbedPayload;
  try {
    payload = JSON.parse(match[1]) as EmbedPayload;
  } catch {
    throw new PlaylistError("UNPARSABLE", "La página de la playlist vino con datos ilegibles.");
  }

  const entity = payload.props?.pageProps?.state?.data?.entity;
  if (!entity) {
    throw new PlaylistError("NOT_FOUND", "Esa playlist es privada o no existe.");
  }

  const songs = (entity.trackList ?? [])
    .map((track) => ({
      title: cleanTitle(track.title ?? ""),
      artist: (track.subtitle ?? "").trim(),
    }))
    .filter((song) => song.title.length > 0);

  if (songs.length === 0) {
    throw new PlaylistError("EMPTY", "Esa playlist no tiene canciones.");
  }

  return {
    id,
    name: entity.name?.trim() || "Playlist",
    owner: entity.subtitle?.trim() ?? "",
    songs,
  };
}

export async function fetchPlaylist(
  input: string,
  fetchImpl: typeof fetch = fetch,
): Promise<Playlist> {
  const id = extractPlaylistId(input);
  const response = await fetchImpl("https://open.spotify.com/embed/playlist/" + id, {
    headers: { "user-agent": "Mozilla/5.0 (compatible; music-bingo)" },
  });
  if (!response.ok) {
    throw new PlaylistError("NOT_FOUND", "Spotify respondió " + response.status + " para ese link.");
  }
  return parsePlaylistPage(await response.text(), id);
}

/** Parses a hand-written list: one "Title - Artist" per line. */
export function parseSongList(text: string): Song[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith("#"))
    .map((line) => {
      const separator = /\s+[-–—]\s+|\t|\s{2,}/.exec(line);
      if (!separator) return { title: cleanTitle(line), artist: "" };
      return {
        title: cleanTitle(line.slice(0, separator.index)),
        artist: line.slice(separator.index + separator[0].length).trim(),
      };
    });
}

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

/** Spotify collections whose embed page lists their tracks the same way. */
export type SourceKind = "playlist" | "album";

export interface SpotifySource {
  readonly kind: SourceKind;
  readonly id: string;
}

const ID = "([A-Za-z0-9]{22})";
const SHARE_LINK = new RegExp("spotify\\.com/(?:intl-[a-z]{2}/)?(playlist|album)/" + ID);
const PATTERNS = [SHARE_LINK, new RegExp("^spotify:(playlist|album):" + ID + "$")];
const BARE_ID = new RegExp("^" + ID + "$");

/** Accepts a playlist or album share link, a spotify: URI, or a bare playlist id. */
export function extractSource(input: string): SpotifySource {
  const value = input.trim();
  for (const pattern of PATTERNS) {
    const match = pattern.exec(value);
    if (match?.[1] && match[2]) return { kind: match[1] as SourceKind, id: match[2] };
  }
  const bare = BARE_ID.exec(value);
  if (bare?.[1]) return { kind: "playlist", id: bare[1] };
  throw new PlaylistError(
    "INVALID_URL",
    "Ese link no parece ser de una playlist o un álbum de Spotify.",
  );
}

/** The embed page lists at most this many tracks, whatever the playlist's length. */
export const EMBED_TRACK_LIMIT = 100;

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
    throw new PlaylistError("NOT_FOUND", "Ese link es privado o no existe.");
  }

  const songs = (entity.trackList ?? [])
    .map((track) => ({
      // Spotify joins artists with non-breaking spaces, which would keep a long list from wrapping.
      title: cleanTitle((track.title ?? "").replace(/\u00a0/g, " ")),
      artist: (track.subtitle ?? "").replace(/\u00a0/g, " ").trim(),
    }))
    .filter((song) => song.title.length > 0);

  if (songs.length === 0) {
    throw new PlaylistError("EMPTY", "Ese link no tiene canciones.");
  }

  return {
    id,
    name: entity.name?.trim() || "Playlist",
    owner: entity.subtitle?.trim() ?? "",
    songs,
  };
}

const HEADERS = { "user-agent": "Mozilla/5.0 (compatible; music-bingo)" };

/** Short links the mobile app shares, which land on the full playlist URL. */
const SHORT_LINK = /^https?:\/\/(?:spotify\.link|spotify\.app\.link)\/\S+$/;

/** Whether the text is a link this app can load, so pasting it can load right away. */
export function isLoadableLink(input: string): boolean {
  const value = input.trim();
  if (SHORT_LINK.test(value)) return true;
  try {
    extractSource(value);
    return true;
  } catch {
    return false;
  }
}

async function resolveSource(input: string, fetchImpl: typeof fetch): Promise<SpotifySource> {
  const value = input.trim();
  if (!SHORT_LINK.test(value)) return extractSource(value);

  try {
    const response = await fetchImpl(value, { headers: HEADERS });
    const landing = SHARE_LINK.exec(response.url) ?? SHARE_LINK.exec(await response.text());
    if (landing?.[1] && landing[2]) return { kind: landing[1] as SourceKind, id: landing[2] };
  } catch {
    // An unreachable short link reads as an invalid one.
  }
  return extractSource(value);
}

export async function fetchPlaylist(
  input: string,
  fetchImpl: typeof fetch = fetch,
): Promise<Playlist> {
  const { kind, id } = await resolveSource(input, fetchImpl);
  const response = await fetchImpl("https://open.spotify.com/embed/" + kind + "/" + id, {
    headers: HEADERS,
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

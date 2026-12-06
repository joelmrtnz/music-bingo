import { NextResponse } from "next/server";

import { PlaylistError, fetchPlaylist } from "@/lib/spotify";

/**
 * Spotify's embed page is fetched server side: the browser cannot read it
 * directly (no CORS headers) and this keeps the client free of scraping.
 */
export async function POST(request: Request) {
  let url: unknown;
  try {
    ({ url } = (await request.json()) as { url?: unknown });
  } catch {
    return NextResponse.json({ error: "Mandá un body JSON con una url." }, { status: 400 });
  }

  if (typeof url !== "string" || url.trim().length === 0) {
    return NextResponse.json({ error: "Pegá el link de una playlist o un álbum de Spotify." }, { status: 400 });
  }

  try {
    const playlist = await fetchPlaylist(url);
    return NextResponse.json(playlist, {
      headers: { "cache-control": "public, max-age=300" },
    });
  } catch (cause) {
    if (cause instanceof PlaylistError) {
      const status = cause.code === "INVALID_URL" ? 400 : 404;
      return NextResponse.json({ error: cause.message, code: cause.code }, { status });
    }
    return NextResponse.json({ error: "No se pudo contactar a Spotify." }, { status: 502 });
  }
}

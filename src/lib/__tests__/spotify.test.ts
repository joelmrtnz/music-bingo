import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import {
  PlaylistError,
  extractSource,
  fetchPlaylist,
  parsePlaylistPage,
  parseSongList,
} from "../spotify";

const fixture = readFileSync(
  fileURLToPath(new URL("./embed-page.fixture.html", import.meta.url)),
  "utf8",
);

const ID = "3F4d3UHVUzh54pQ25smJ4l";

describe("extractSource", () => {
  it.each([
    "https://open.spotify.com/playlist/" + ID,
    "https://open.spotify.com/playlist/" + ID + "?si=abc&utm_source=whatsapp",
    "https://open.spotify.com/intl-es/playlist/" + ID,
    "spotify:playlist:" + ID,
    ID,
  ])("reads a playlist from %s", (input) => {
    expect(extractSource(input)).toEqual({ kind: "playlist", id: ID });
  });

  it.each([
    "https://open.spotify.com/album/" + ID,
    "https://open.spotify.com/intl-es/album/" + ID + "?si=abc",
    "spotify:album:" + ID,
  ])("reads an album from %s", (input) => {
    expect(extractSource(input)).toEqual({ kind: "album", id: ID });
  });

  it("rejects anything else", () => {
    expect(() => extractSource("https://example.com/playlist/123")).toThrowError(PlaylistError);
    expect(() => extractSource("https://open.spotify.com/artist/" + ID)).toThrowError(
      PlaylistError,
    );
    expect(() => extractSource("")).toThrowError(
      expect.objectContaining({ code: "INVALID_URL" }),
    );
  });
});

describe("parsePlaylistPage", () => {
  it("lets a long list of artists wrap", () => {
    const data = {
      props: {
        pageProps: {
          state: {
            data: {
              entity: {
                name: "x",
                trackList: [{ title: "Song", subtitle: "Justice,\u00a0Tame Impala,\u00a0SZA" }],
              },
            },
          },
        },
      },
    };
    const html =
      '<script id="__NEXT_DATA__" type="application/json">' + JSON.stringify(data) + "</script>";

    expect(parsePlaylistPage(html, ID).songs[0]?.artist).toBe("Justice, Tame Impala, SZA");
  });

  it("reads name, owner and tracks from a real embed page", () => {
    const playlist = parsePlaylistPage(fixture, ID);

    expect(playlist.name).toBe("bingo musical");
    expect(playlist.owner).toBe("luariela");
    expect(playlist.songs).toHaveLength(5);
    expect(playlist.songs[0]).toEqual({
      title: "Te propongo esta noche",
      artist: "Luis Miguel",
    });
  });

  it("fails loudly when the page has no data blob", () => {
    expect(() => parsePlaylistPage("<html><body>nope</body></html>", ID)).toThrowError(
      expect.objectContaining({ code: "UNPARSABLE" }),
    );
  });

  it("reports a private or missing playlist", () => {
    const empty = '<script id="__NEXT_DATA__" type="application/json">{"props":{}}</script>';

    expect(() => parsePlaylistPage(empty, ID)).toThrowError(
      expect.objectContaining({ code: "NOT_FOUND" }),
    );
  });

  it("reports a playlist with no tracks", () => {
    const blob = JSON.stringify({
      props: { pageProps: { state: { data: { entity: { name: "x", trackList: [] } } } } },
    });
    const html = '<script id="__NEXT_DATA__" type="application/json">' + blob + "</script>";

    expect(() => parsePlaylistPage(html, ID)).toThrowError(
      expect.objectContaining({ code: "EMPTY" }),
    );
  });
});

describe("fetchPlaylist", () => {
  it("asks for the embed page and parses the answer", async () => {
    const calls: string[] = [];
    const fakeFetch = (async (url: string) => {
      calls.push(String(url));
      return new Response(fixture, { status: 200 });
    }) as unknown as typeof fetch;

    const playlist = await fetchPlaylist("https://open.spotify.com/playlist/" + ID, fakeFetch);

    expect(calls).toEqual(["https://open.spotify.com/embed/playlist/" + ID]);
    expect(playlist.songs).toHaveLength(5);
  });

  it("asks for the album embed page when given an album", async () => {
    const calls: string[] = [];
    const fakeFetch = (async (url: string) => {
      calls.push(String(url));
      return new Response(fixture, { status: 200 });
    }) as unknown as typeof fetch;

    await fetchPlaylist("https://open.spotify.com/album/" + ID, fakeFetch);

    expect(calls).toEqual(["https://open.spotify.com/embed/album/" + ID]);
  });

  it("follows a short link from the mobile app to its playlist", async () => {
    const calls: string[] = [];
    const fakeFetch = (async (url: string) => {
      calls.push(String(url));
      if (String(url).startsWith("https://spotify.link/")) {
        return new Response('<a href="https://open.spotify.com/playlist/' + ID + '?si=x">', {
          status: 200,
        });
      }
      return new Response(fixture, { status: 200 });
    }) as unknown as typeof fetch;

    const playlist = await fetchPlaylist("https://spotify.link/AbCdEf123", fakeFetch);

    expect(calls[1]).toBe("https://open.spotify.com/embed/playlist/" + ID);
    expect(playlist.songs).toHaveLength(5);
  });

  it("rejects a short link that leads nowhere", async () => {
    const fakeFetch = (async () => new Response("<html></html>", { status: 200 })) as unknown as typeof fetch;

    await expect(fetchPlaylist("https://spotify.link/nothing", fakeFetch)).rejects.toThrowError(
      expect.objectContaining({ code: "INVALID_URL" }),
    );
  });

  it("surfaces a failed request", async () => {
    const fakeFetch = (async () => new Response("", { status: 404 })) as unknown as typeof fetch;

    await expect(fetchPlaylist(ID, fakeFetch)).rejects.toThrowError(
      expect.objectContaining({ code: "NOT_FOUND" }),
    );
  });
});

describe("parseSongList", () => {
  it("splits a hand-written list on dashes, tabs and wide gaps", () => {
    const songs = parseSongList(
      ["Vogue - Madonna", "Conga — Gloria Estefan", "Torero\tChayanne", "# a comment", "  "].join(
        "\n",
      ),
    );

    expect(songs).toEqual([
      { title: "Vogue", artist: "Madonna" },
      { title: "Conga", artist: "Gloria Estefan" },
      { title: "Torero", artist: "Chayanne" },
    ]);
  });

  it("keeps a bare title when no artist is given", () => {
    expect(parseSongList("September")).toEqual([{ title: "September", artist: "" }]);
  });
});

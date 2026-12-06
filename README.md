# Music Bingo

Turn a Spotify playlist into printable bingo cards. Put the playlist on shuffle, hand out the
cards, cross songs off as they play.

The interesting part is not the printing, it is the **fairness**: with a 32-song playlist and 9
songs per card, two cards drawn at random share about three songs, and it takes very little bad
luck for two players to complete a card on the very same track. This project treats that as a
correctness problem — every deck is generated to be as distinct as the playlist allows, then
audited against explicit rules before it can be printed.

![The studio: controls, audit panel and the printable sheet](docs/screenshot.png)

## The rules a deck must satisfy

| Rule | Why it matters |
| --- | --- |
| No song appears twice on the same card | Otherwise one track crosses off two cells |
| Every row has exactly one free cell | Every row is worth the same when calling a line |
| Free cells are never all in the same column | Keeps the board from looking (and playing) lopsided |
| No two cards are identical | Two players would win on the same song, always |
| Any two cards differ by at least *N* songs (default 3) | Ties become unlikely rather than merely improbable |
| The playlist is spread evenly across the deck | No song is dead weight, none is over-used |

`validateDeck` returns every violation it finds, with the card numbers involved. `generateDeck`
runs it on its own output and throws rather than hand back a deck that breaks a rule.

## Using the library

```ts
import { generateDeck, validateDeck } from "@/core";

const deck = generateDeck({
  songs: [{ title: "Dancing Queen", artist: "ABBA" } /* ... */],
  cards: 18,
  size: "medium",     // small 3x3 (6 songs), medium 3x4 (9), large 4x5 (16)
});

deck.worstOverlap;        // 3 -> the closest pair still differs by 6 songs
deck.minDifferentSongs;   // 3 -> the floor this deck was checked against
validateDeck(deck);       // [] -> nothing to report
```

`rows` and `cols` override the preset for any board you like, and `freeCellPerRow: false` fills
every cell with a song.

`minDifferentSongs` defaults to `"auto"`: it asks for three when the playlist can afford it and
relaxes when it cannot, so a short playlist degrades instead of failing. Pass a number to demand
one yourself, and the generator refuses impossible requests instead of quietly producing a bad
deck. Two cards of N songs drawn from a pool of P always share at least `2N - P` of them, so with
10 songs and 9 per card no pair can differ by 3: that throws `IMPOSSIBLE_DISTINCTNESS` with the
number of songs you would need to add.

`fitCards: true` trades the refusal for as many cards as the rules allow: ask for 100 cards from 12 songs and you get the few that stay distinct, in a deck shorter than requested. The studio uses it and tells the player how many cards their playlist supports.

`simulateGame(deck, songs)` plays the playlist in random order 500 times over a finished deck and returns the median number of songs until the first line and the first full card; the studio turns it into minutes at 40 seconds per song.

## How the deck is built

Cards are chosen one at a time. For each card the generator draws thousands of candidate song
sets, biased toward the songs used least so far, and keeps the one that shares the fewest songs
with the cards already placed. It stops early only on a candidate nothing could beat — the
overlap the pool size makes unavoidable — and otherwise spends the whole budget, because
settling for "good enough" is measurably worse: over 30 runs of an 18-card deck, giving up early
left 2 decks at an overlap of 4, while the full search reached 3 every time. Songs are handled as
indexes into a `Uint8Array` membership mask since the search runs millions of comparisons; a deck
takes about 170ms.

Randomness comes from the platform CSPRNG (`crypto.getRandomValues`), drawn in blocks of 4096
words so per-value calls do not dominate the run.

## Printing

There is no PDF library here. The sheet is laid out in real millimetres on A4 pages, the preview
scales that exact markup down to fit the column, and **Imprimir** hands it to the browser's own
print pipeline (which also saves to PDF). Card colours are printed without ticking "Background
graphics", thanks to `print-color-adjust: exact`. What you see is literally what gets printed, and the app ships zero
rendering dependencies.

Cards come in three looks that keep the same colours: Elegante (script headline), Moderno (bold sans, straight edges) and Clásico (serif headline in a double frame). Each is a set of `[data-design]` rules over the same card markup.

Two cards per A4 page (one for large boards), with a dashed cut guide running edge to edge.

Cards rotate through six pastel palettes, which is what makes a stack of them easy to hand out
and easy to find again on a crowded table. The picker can pin every card to a single colour
instead, or to a monochrome set drawn to stay legible on a black-and-white printer -- nine colour
sheets are not free.

## Playlists

Paste any public Spotify playlist link. The server route reads the playlist from Spotify's public
embed page — no API key, no OAuth, no account. Private playlists are not reachable that way; for
those, or for anything that is not on Spotify, the second tab takes one `Title - Artist` per line.

Catalogue titles carry noise that no one sings — `- Radio Edit`, `- Remasterizado 2007`,
`[Spanish Version]`. The edition tail is always dropped; a trailing parenthetical goes too, but
only when the title is still too long for its cell, since it is often part of the real name.
`Everybody (Backstreet's Back) - Radio Edit` becomes `Everybody`, while `...Baby One More Time`
is left alone.

The interface is in Spanish. The library, its API and this document are in English.

## Running it

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # the rules, as tests
npm run typecheck
npm run build
```

## Layout

```
src/core/      pure TypeScript, no dependencies: types, RNG, generator, validator
src/lib/       Spotify embed parser, deck audit, card palettes
src/app/        Next.js App Router page and the /api/playlist route
src/components/ studio UI and the printable sheet
```

The core knows nothing about React, colours or paper sizes; it is tested on its own.

## Tests

`npm test` covers the invariants over many freshly generated decks, and — just as importantly —
checks that the validator actually catches the things it claims to: a planted duplicate, twin
cards, a row with two free cells, free cells stacked in a column. A rule nobody has watched fail
is not a rule. The Spotify parser runs against a saved copy of a real embed page.

## Licence

MIT.

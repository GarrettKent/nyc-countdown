# Christmas Eve countdown

This started as a present that stayed locked until 11:00 AM Central on Christmas Eve, 2026.
It has been opened. The present is a trip to New York to see the Warriors play the Knicks at
Madison Square Garden on Saturday, February 13, 2027 at 8:30 PM Eastern.

The page now opens straight on the countdown to tipoff. **Replay the unwrapping**, at the
bottom, plays the box opening and the announcement again, then comes back to the countdown.

The locked version (the first countdown, the shakeable box, and Jingles the elf's guess box)
is in the git history at commit `629836b`. Guesses made back then are still saved in the
browser they were typed in, and show up there under **Your guesses**.

## The files

- `index.html`, `style.css`, `main.js`: the page, the wrapped box, and the replay.
- `gift.js`, `gift.css`: the game countdown and photo slideshow.
- `reveal.js`, `reveal.css`: the announcement that plays after the box opens.
- `images/`: the slideshow photos and their credits.
- `preview.png`: the picture that shows when the link is shared.

## Running it locally

```bash
python3 -m http.server 8000
```

then open `http://localhost:8000/`.

To see the page at another moment, add `?warp=` and a time to the address. For example,
`?warp=2027-02-13T20:29:50-05:00` is ten seconds before tipoff.

## Changing things

- Who it is for: `recipientName` at the top of `main.js`.
- When the game starts: `tipoffTime` at the top of `gift.js`.
- After changing `main.js` or `style.css`, raise the `?v=` number on both in `index.html`, so
  browsers do not mix the new page with an old saved copy.

## Hosting

Plain HTML, CSS and JavaScript with no build step. Served with GitHub Pages from the
`main` branch.

Photo credits are listed on the page itself.

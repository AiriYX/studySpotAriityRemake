# Studyspot

Pick when _and_ where to study together. Pages: animated index (`#/`), sign-in placeholder (`#/signin`), When (`#/when`), Where (`#/where`), Decide (`#/decide`) and the focus room (`#/focus`).

```bash
npm install
npm run dev
```

## Where things are

| Folder           | What's in it                                                                         |
| ---------------- | ------------------------------------------------------------------------------------ |
| `src/App.tsx`    | Picks which page to show                                                             |
| `src/pages`      | One folder per page: `landing`, `sign-in`, `when`, `where`, `decide`, `focus`        |
| `src/components` | Pieces used on more than one page, including the `buddies` and `scenery` drawings    |
| `src/state`      | The shared plan and everything a page can do with it (`usePlanner`)                  |
| `src/lib`        | Plain logic with no React: dates, votes, best times, weather, schedule reading, maps |
| `src/styles`     | One stylesheet per page, plus shared ones                                            |

Run `npm run format` to tidy the code and `npm run build` to check it.

## What is real

- **Map:** live street map. Uses OpenFreeMap by default. Copy `.env.example` to `.env.local` and add a Google Maps JavaScript API key to use Google Maps instead.
- **Weather:** hourly forecast from Open-Meteo (no key), with rain and snow warnings for the chosen time.
- **Living sky:** the index page follows New York's clock, sunrise, sunset and weather (`src/lib/sky.ts`); drag the sun to change the hour. The final page shows the sky at your session's hour.
- **Focus room:** study timer with sounds generated in the browser (`src/pages/focus`, `src/lib/sound.ts`). Each person runs their own timer.
- **Invite picture:** a PNG drawn in the browser (`src/pages/decide/drawInvite.tsx`).
- **Schedule import:** reads `.ics` files and text-based PDFs in the browser (`src/lib/schedule`); nothing is uploaded. Scanned PDFs are not supported.
- **Place search:** Photon by Komoot. The text typed in "Suggest a place" is sent there.
- **Availability, votes, added spots:** saved in this browser. "Copy invite link" (in Group) packs the whole plan into a URL.

## What is not

- **Sign-in is a placeholder** (`src/pages/sign-in/SignInPage.tsx`). It checks nothing and keeps only a first name in the browser.
- **Seat numbers are sample estimates** (`src/lib/seats.ts`). Google's Places API has no popular-times field, so this needs another source.
- **No live sync.** A plan link is a copy; friends' changes do not flow back. That needs a small backend.
- Opening hours are not checked. Walking times and weather are for City College (`CAMPUS` in `src/lib/config.ts`).

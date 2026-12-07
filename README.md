# Studyspot

Pick when *and* where to study together. Pages: animated index (`#/`), sign-in placeholder (`#/signin`), When (`#/when`), Where (`#/where`), Decide (`#/decide`) and the focus room (`#/focus`).

```bash
npm install
npm run dev
```

## What is real
- **Map:** live street map. Uses OpenFreeMap by default. Copy `.env.example` to `.env.local` and add a Google Maps JavaScript API key to use Google Maps instead.
- **Weather:** hourly forecast from Open-Meteo (no key), with rain and snow warnings for the chosen time.
- **Living sky:** the index page follows New York's clock, sunrise, sunset and weather (`src/sky.ts`); drag the sun to change the hour. The final page shows the sky at your session's hour.
- **Focus room:** study timer with sounds generated in the browser (`src/Focus.tsx`, `src/sound.ts`). Each person runs their own timer.
- **Invite picture:** a PNG drawn in the browser (`src/Poster.tsx`).
- **Schedule import:** reads `.ics` files and text-based PDFs in the browser (`src/schedule.ts`); nothing is uploaded. Scanned PDFs are not supported.
- **Place search:** Photon by Komoot. The text typed in "Suggest a place" is sent there.
- **Availability, votes, added spots:** saved in this browser. "Copy invite link" (in Group) packs the whole plan into a URL.

## What is not
- **Sign-in is a placeholder** (`SignIn` in `src/Landing.tsx`). It checks nothing and keeps only a first name in the browser.
- **Seat numbers are sample estimates** (`seatsTaken` in `src/plan.ts`). Google's Places API has no popular-times field, so this needs another source.
- **No live sync.** A plan link is a copy; friends' changes do not flow back. That needs a small backend.
- Opening hours are not checked. Walking times and weather are for City College (`CAMPUS` in `src/plan.ts`).

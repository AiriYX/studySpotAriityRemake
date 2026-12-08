# Studyspot

Pick when _and_ where to study together. Pages: public landing (`#/`), sign-in (`#/signin`), personal home (`#/home`), When (`#/when`), Where (`#/where`), Decide (`#/decide`) and the focus room (`#/focus`).

```bash
npm install
npm run dev
```

## Hosted Supabase setup

The React app runs on localhost; Supabase hosts authentication, PostgreSQL, the API, and realtime updates. No Docker or separate Express server is needed.

1. Create a project at [Supabase](https://supabase.com/dashboard).
2. In its SQL Editor, run `supabase/migrations/202612080001_shared_planning.sql` once. This creates the tables, row-level access rules, authenticated database functions, and realtime publication entry.
3. Copy `.env.example` to `.env.local`. Set `VITE_SUPABASE_URL` to your project URL and `VITE_SUPABASE_PUBLISHABLE_KEY` to its **publishable** key (the legacy **anon** key also works). Find them in the project's Connect dialog or API settings. Never put a secret/service-role key, database password, or connection string in a `VITE_` variable: these variables are public browser code.
4. Under Authentication > URL Configuration, set the Site URL to `http://localhost:5173` and add `http://localhost:5173/**` to the redirect allowlist. If Vite uses another port or you deploy the frontend later, add that URL too.
5. Keep the Email provider enabled. Configure the project's minimum password length as at least eight characters. With email confirmation enabled, users must follow the confirmation email before signing in. For public use, configure custom SMTP and appropriate Auth rate limits.
6. Restart `npm run dev`, open `#/signin`, and create an account. A fresh account gets an empty group with no hours, places or votes. The database still adds five starter places to each group, and the app hides them until somebody votes for one (`withoutStarterSpots`). Guests start empty too.

Open **Group** to rename your group, copy its invitation, paste a friend's invite link or code, or create, switch or delete groups. Test sharing with a second account in another browser profile: open the invitation, sign in, and join. Availability, suggestions, votes, and confirmed sessions should update in both browsers. Realtime uses the `study_groups` table; the app also refreshes on focus, reconnection, and every 15 seconds to recover missed events.

Only group members can read a group's data. Database functions derive the acting user from Supabase Auth, so members cannot submit someone else's availability or votes. Only the owner can rename or delete the group, remove other members, or disable an old invite link. Any member can suggest/remove places and confirm/reopen a session. Treat invite links as private: anyone with a valid link and an account can join, up to eight people.

Imported schedule files and class details stay on the device, stored separately per signed-in account; only the derived free hours are shared. Guest mode remains browser-only, and its older snapshot invitations still work separately. Guest plans are not automatically uploaded when signing in. Leave both Supabase variables blank to run only the guest demo.

## Home

Signing in opens `#/home`, with **Coming up** and **Exam countdown**, using the
same cards and styling as before. The public landing page keeps the animated sky,
introduction, and getting-started links without personal calendar sections.
Signed-in visits to the landing page return to Home; logging out returns to the
public landing page. The logo, account menu, focus-room exit, and due-date popout
lead back to Home while signed in. Profile and group-invitation links keep their
existing sign-in flow. Guests can use Home with browser-only data.

## Profile

Click your name/avatar in the planner header for **My profile** and **Log out**.
Dynamic profile routes use `#/profile/:userId`. Your own route lets you change
your display name, add a bio (up to 300 characters), and choose one of four orange characters; other members of
your current group have read-only profiles. Open **Group** and select a member's
orange to view their profile. Unknown IDs show an unavailable message. The older
`#/profile` route still opens your own profile. Guest changes stay in this browser;
signed-in changes are saved to the account and all its groups. Signed-in users can
change their password by entering their current password and confirming a new one
(at least eight characters).

Your profile also ranks your most frequent study buddies by past confirmed
sessions, across all your groups. Sessions count after their scheduled end in New
York time; this is planned participation, not verified attendance. Reopening or
replacing an unfinished session cancels it from the ranking; past sessions remain.
Guest history stays in this browser and is not uploaded when signing in.

For existing Supabase projects, run
`supabase\migrations\202612080002_profiles.sql` once in the SQL Editor before
saving signed-in profiles, then run
`supabase\migrations\202612080003_profile_details.sql` for bios and study history.
New projects should run all three migration files in order. History starts with
the currently confirmed session and future confirmations; older overwritten
sessions cannot be recovered.

Deleting a signed-in group needs a `delete_study_group(p_group uuid)` database function, which isn't written yet.

## Exam countdowns

Run `supabase\migrations\202612080004_due_items.sql` after the profile migrations.
Signed-in countdowns are private to the account and stored in PostgreSQL. Logging
out hides the cards, reminders, and popout entries immediately without deleting
the database rows; signing back in restores them, including on another device.
Other accounts cannot read or remove them. Updates reload on focus, reconnection,
and every minute.

Older browser-only countdowns are not imported. Guest countdowns stay separate
in this browser and are cleared when the guest logs out.

## Where things are

| Folder                | What's in it                                                                         |
| --------------------- | ------------------------------------------------------------------------------------ |
| `src/App.tsx`         | Picks which page to show                                                             |
| `src/pages`           | One folder per page, including `landing`, `home`, `sign-in`, and the planner         |
| `src/components`      | Pieces used on more than one page, including the `buddies` and `scenery` drawings    |
| `src/state`           | The shared plan and everything a page can do with it (`usePlanner`)                  |
| `src/lib`             | Plain logic with no React: dates, votes, best times, weather, schedule reading, maps |
| `src/styles`          | One stylesheet per page, plus shared ones                                            |
| `supabase/migrations` | PostgreSQL schema, access policies, and server-side planning operations              |

Run `npm run format` to tidy the code and `npm run build` to check it.

## What is real

- **Map:** live street map. Uses OpenFreeMap by default. Copy `.env.example` to `.env.local` and add a Google Maps JavaScript API key to use Google Maps instead.
- **Weather:** hourly forecast from Open-Meteo (no key) for where you are, or City College without your location, refreshed every 30 minutes. The calendar shows each day's weather and marks rainy or snowy hours, with a key below it. The Where page warns you if your chosen time is wet.
- **Living sky:** the index page follows New York's clock (signed-in pages follow yours once your location is known), sunrise, sunset and weather (`src/lib/sky.ts`); drag the sun to change the hour. The final page shows the sky at your session's hour.
- **Focus room:** study timer with sounds generated in the browser (`src/pages/focus`, `src/lib/sound.ts`). Each person runs their own timer.
- **Invite picture:** a PNG drawn in the browser (`src/pages/decide/drawInvite.tsx`).
- **Schedule import:** reads `.ics` files and text-based PDFs in the browser (`src/lib/schedule`); nothing is uploaded. Scanned PDFs are not supported.
- **Your location:** asked for after you sign in or continue as a guest. It sets the weather, starts the map where you are and measures walking times from you. Open-Meteo gets it rounded to about 1 km. It is never saved or shared with the group. Without permission everything is based on City College.
- **Place search:** Google Places when there is a Maps key (turn on "Places API (New)" for it), or Photon by Komoot when there isn't. It gets the text you type and your location rounded to about 100 m.
- **Gemini's pick:** finds real cafés and libraries near you with the same place search, then Gemini chooses one for your time, weather and group size. Needs `GEMINI_API_KEY` in `.env.local`. Gemini gets only place names, walking times and session details. The key stays in the Vite server (`server/geminiPick.js`), so a static host such as GitHub Pages can't run this; move that file's logic to a server function, such as a Supabase Edge Function, before deploying.
- **Accounts and shared groups:** Supabase email/password sign-up and sign-in when configured. Availability, votes, added spots, group membership, and confirmed sessions persist in PostgreSQL.
- **Invitations and live sync:** signed-in users share one group through a private invitation link. Changes sync between members. In guest mode, data stays in browser storage and invitations carry a separate snapshot.

## What is not

- **Google sign-in is not connected.** Authentication currently uses Supabase email/password.
- **Seat numbers are sample estimates** (`src/lib/seats.ts`). Google's Places API has no popular-times field, so this needs another source.
- Opening hours are not checked. The fallback location is City College (`CAMPUS` in `src/lib/config.ts`).

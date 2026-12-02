---
name: add-event
description: Import a new event into data/events from a screenshot of the final standings plus the list of decks by place. Use when the user sends a standings screenshot and decks, or asks to add or import an event (SideQuest weekly, Futurex monthly, FNM and similar).
---

# Add an event from a standings screenshot

The user gives:
- one or more screenshots of the final standings (rank, player, points, W-L-D);
- the decks, one per player, in standings order (1st place first). A line may also name the player ("Marcin - Sligh") or give colors for a new deck ("Pox (Br)");
- optionally the date, the venue and the kind of event.

Invoking this skill is the request to import, check and commit the event. Do not push: the user pushes.

Only standings are tracked (no pairings, rounds or game scores). Schema: `src/lib/schema.ts`. Import logic: `scripts/add-event.mjs`, `scripts/lib/normalize-incoming-event.mjs`.

## 1. Check the repository

- `git status -sb`: clean working tree on `main`. Otherwise tell the user and stop.
- Node >= 22.6 and `node_modules` must exist (the scripts import `zod`). If it is missing, run `npm ci`; if that fails, tell the user.
- Read `data/players.json` and `data/decks.json`. The newest file in `data/events/` is a format sample.

## 2. Event metadata

| Venue | `place` | `location` | usual `type` |
|---|---|---|---|
| SideQuest (Gdańsk) | `SideQuest` | `Gdansk` | `weekly` (Mondays) |
| Futurex (Gdynia) | `Futurex` | `Gdynia` | `monthly` |

- Date `YYYY-MM-DD`: from the user, otherwise from the screenshot; if neither has it, ask.
- Venue and type: from the user. A Monday with no other hint is SideQuest weekly.
- An event that is neither weekly nor monthly (e.g. FNM): set `name` (`"FNM Futurex"`) and `place`, omit `type`; the id is built from the name (`2026-11-13-fnm-futurex`).
- Never write `id`, `mode`, `rounds`, `localId` or `game`: the schema is strict.

## 3. Transcribe the standings

For each row take the rank, the name exactly as shown, points and wins/losses/draws. Merge several screenshots by rank. Then check:
- points = 3 x wins + draws on every row;
- the number of decks equals the number of rows (otherwise ask);
- over the whole event the draws add up to an even number, and total wins - total losses = number of byes (0 for an even player count, at most one per round). If a check fails, re-read the screenshot; if it is still off, ask.

A player with fewer matches dropped: record what the screenshot shows. A bye is already a win in the record.

## 4. Resolve players (`data/players.json`)

Compare names ignoring case and diacritics: screens often drop Polish letters and cut long names with "...".
- Known player: `"playerRef": "<id>"`.
- A cut or differently spelled name that plausibly matches one registry player: ask, do not guess.
- New player: `"playerName": "<full name, with diacritics if known>"`; the import creates the profile.
- Some profiles have cut names (`Marek Pałub...`, `Bartłomiej Bry...`, `Michał Boj...`). If the screenshot shows the full name, propose a rename (step 7).

## 5. Resolve decks (`data/decks.json`)

A deck matches by `name` or `aliases`, ignoring case and diacritics but not spaces ("MonoB" is not "Mono B").
- Known deck: `"deck": { "name": "<registry name>" }`; colors come from the registry.
- Synonym of a known deck: once the user confirms, add the alias to the registry (snippet below) and use the registry name.
- New deck: `"deck": { "name": "...", "colors": "..." }`. Colors are WUBRG letters, main colors uppercase, splash lowercase (`URw`, `Br`, `uB`); five colors is `WUBRG`. Do not invent colors: take them from the user's list or ask. An unknown deck is `Unknown Deck`.
- A deck keeps one entry whatever its splash (Pox stays Pox; ask whether to change the registry colors). Look-alike pairs exist (TerraOath / RG TerraOath, Humans / UW Humans): use the exact name given, and ask when it is unclear whether a name is a new deck or a known one with a color prefix.

Adding an alias (keeps the registry sorted and validated), from the repo root:

```bash
node --input-type=module -e "
import { loadDecks, saveDecks } from './scripts/lib/decks.mjs';
const decks = await loadDecks('.');
const deck = decks.find((d) => d.id === 'mono-black-clerics');
deck.aliases = [...(deck.aliases ?? []), 'MonoB Clerics'];
await saveDecks('.', decks);
"
```

## 6. Ask once, then import

If anything is open (date or venue, an uncertain player, new deck colors, a synonym, a failed check), ask all questions in one message with a compact table: rank, name -> player id or NEW, deck -> registry name or NEW (colors), W-L-D, points. If nothing is open, do not ask: carry on to the commit.

Write the draft outside the repository (e.g. `/tmp/event-<date>.json`) so no untracked files are left behind:

```json
{
  "place": "SideQuest",
  "type": "weekly",
  "date": "2026-12-07",
  "location": "Gdansk",
  "standings": [
    { "rank": 1, "playerRef": "marcin-gornowicz", "points": 9, "deck": { "name": "Sligh" }, "match": { "wins": 3, "losses": 0, "draws": 0 } },
    { "rank": 2, "playerName": "Jan Nowak", "points": 6, "deck": { "name": "Mono Blue Faeries", "colors": "U" }, "match": { "wins": 2, "losses": 1, "draws": 0 } }
  ]
}
```

Then, from the repo root:

```bash
npm run add-event -- --file /tmp/event-<date>.json --dry-run
```

The "Would add new players / decks" lines must list exactly the players and decks you expect to be new; an unexpected one means a missed match, so fix the draft. Then run it again without `--dry-run`. If it reports an event on the same day, ask the user; pass `--allow-same-day` only for a different event.

## 7. Renames (only when needed, before the event commit)

```bash
npm run rename-player -- <old-id> <new-id> --name "<Full Name>" --dry-run
npm run rename-player -- <old-id> <new-id> --name "<Full Name>"
git add -u data/
git commit -m "data: rename player <Old Name> to <New Name>"
```

The rename rewrites past events. `playerName` in event files is cosmetic; the site takes names from the registry.

## 8. Check and commit

```bash
npm run check-data
npm test
git add data/events/<id>.json data/players.json data/decks.json
git commit -m "event: add <name> (standings-only)"
```

- `check-data` validates without writing; do not run `generate-data` for this.
- The new event file is untracked, so add it explicitly.
- `<name>` is the event's `name`, otherwise `<place> <type>`: `event: add SideQuest weekly (standings-only)`, `event: add FNM Futurex (standings-only)`. One line, as in AGENTS.md.
- Fixes before the push: edit the event file (`npm run update-event -- --file data/events/<id>.json` re-normalizes it), rerun the checks, then `git commit --amend --no-edit`.

## 9. Report

Event id and file, new players and decks, commit hash, and a reminder that the commit is not pushed.

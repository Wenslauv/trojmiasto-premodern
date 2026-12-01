// Schema of an event as stored in data/events (after defaults and deck registry are applied)
// and as served to the site. TypeScript types in src/types.ts are inferred from it.
// Used by the scripts (validation) and by the site only as types, so zod is not bundled.
import { z } from 'zod';

const nonEmptyString = z.string().refine((value) => value.trim() !== '', 'must be a non-empty string');

export const recordSchema = z.strictObject({
  wins: z.number(),
  losses: z.number(),
  draws: z.number(),
});

// Signature card of a deck; its art is the background of the deck name.
export const deckCardSchema = z.strictObject({
  id: nonEmptyString,
  name: nonEmptyString,
  artist: nonEmptyString,
  // Vertical part of the art to show, percent; the stylesheet has a default.
  focus: z.number().min(0).max(100).optional(),
});

export const deckRefSchema = z.strictObject({
  name: nonEmptyString,
  colors: nonEmptyString,
  card: deckCardSchema.optional(),
});

// Only standings are tracked: place, player, deck, points and the match record.
// Objects are strict, so fields of the old round-by-round format (rounds, game, mode, localId)
// are rejected instead of silently ignored.
export const standingSchema = z.strictObject({
  playerRef: nonEmptyString.nullish(),
  rank: z.number().int(),
  playerId: nonEmptyString,
  playerName: nonEmptyString,
  points: z.number().int(),
  deck: deckRefSchema,
  match: recordSchema,
});

export const eventSchema = z
  .strictObject({
    id: nonEmptyString,
    name: nonEmptyString,
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'must be a date YYYY-MM-DD'),
    location: nonEmptyString,
    type: z.enum(['weekly', 'monthly']).optional(),
    place: z.enum(['Futurex', 'SideQuest']).optional(),
    standings: z.array(standingSchema).min(1),
  })
  .superRefine((event, ctx) => {
    const playerIds = new Set<string>();
    event.standings.forEach((row, rowIndex) => {
      if (playerIds.has(row.playerId)) {
        ctx.addIssue({ code: 'custom', message: `duplicate playerId "${row.playerId}"`, path: ['standings', rowIndex, 'playerId'] });
      }
      playerIds.add(row.playerId);
    });
  });

export type EventInput = z.infer<typeof eventSchema>;

function formatIssues(error: z.ZodError, hint: string): string {
  const lines = error.issues.slice(0, 10).map((issue) => {
    const where = issue.path.length > 0 ? `${hint}.${issue.path.join('.')}` : hint;
    return `  ${where}: ${issue.message}`;
  });
  const more = error.issues.length > 10 ? `\n  ...and ${error.issues.length - 10} more` : '';
  return `Invalid ${hint}:\n${lines.join('\n')}${more}`;
}

export function validateEvent(event: unknown, hint = 'event'): void {
  const result = eventSchema.safeParse(event);
  if (!result.success) throw new Error(formatIssues(result.error, hint));
}

export function validateEventsArray(events: unknown[]): void {
  const ids = new Set<string>();
  events.forEach((event, index) => {
    const id = (event as { id?: string })?.id;
    validateEvent(event, id ? `event ${id}` : `events[${index}]`);
    if (id && ids.has(id)) throw new Error(`Duplicate event id: ${id}`);
    if (id) ids.add(id);
  });
}

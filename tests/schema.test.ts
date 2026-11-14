import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, test } from 'node:test';
import { validateEvent, validateEventsArray } from '../src/lib/schema.ts';
import type { EventItem } from '../src/types.ts';

const events = JSON.parse(readFileSync(path.join(import.meta.dirname, 'fixtures/events.json'), 'utf8')) as EventItem[];
const sample = events[0];

const clone = <T>(value: T): T => structuredClone(value);
type Loose = Record<string, unknown>;

describe('event schema', () => {
  test('accepts all fixture events', () => {
    assert.doesNotThrow(() => validateEventsArray(events));
  });

  const invalid: Record<string, (e: EventItem) => unknown> = {
    'duplicate playerId': (e) => { e.standings[1].playerId = e.standings[0].playerId; return e; },
    'bad date': (e) => ({ ...e, date: '21.09.2026' }),
    'bad place': (e) => ({ ...e, place: 'Arena' }),
    'empty standings': (e) => ({ ...e, standings: [] }),
    'empty name': (e) => ({ ...e, name: ' ' }),
    'non-integer rank': (e) => { e.standings[0].rank = 1.5; return e; },
    'empty deck colors': (e) => { e.standings[0].deck.colors = ''; return e; },
    'row without match': (e) => { delete (e.standings[0] as Partial<EventItem['standings'][number]>).match; return e; },
    // Fields of the old round-by-round format are not accepted any more.
    'event mode': (e) => ({ ...e, mode: 'standingsOnly' }),
    'standing rounds': (e) => { (e.standings[0] as unknown as Loose).rounds = []; return e; },
    'standing game record': (e) => { (e.standings[0] as unknown as Loose).game = { wins: 2, losses: 1, draws: 0 }; return e; },
    'standing localId': (e) => { (e.standings[0] as unknown as Loose).localId = 'A'; return e; },
  };

  for (const [name, mutate] of Object.entries(invalid)) {
    test(`rejects: ${name}`, () => {
      assert.throws(() => validateEvent(mutate(clone(sample))));
    });
  }

  test('error message points to the field', () => {
    assert.throws(() => validateEvent({ ...clone(sample), date: 'x' }, 'event test'), /event test\.date/);
    assert.throws(() => validateEvent({ ...clone(sample), mode: 'roundByRound' }, 'event test'), /event test: .*"mode"/);
  });
});

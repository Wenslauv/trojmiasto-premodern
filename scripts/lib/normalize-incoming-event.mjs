import { aliasesFromName, buildKnownPlayers, isTruncatedName, playerIdFromName, resolvePlayerReference } from './players.mjs';
import { buildKnownDecks, newDeck, resolveDeck } from './decks.mjs';

function normalizeText(value) {
  if (typeof value !== 'string') return '';
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ');
}

function normalizeEventType(value) {
  if (typeof value !== 'string') return null;
  const text = value.trim().toLowerCase();
  if (text === 'weekly' || text === 'monthly') return text;
  if (text.includes('weekly')) return 'weekly';
  if (text.includes('monthly')) return 'monthly';
  return null;
}

function normalizePlace(value) {
  if (typeof value !== 'string') return null;
  const text = value.trim().toLowerCase();
  if (text === 'futurex') return 'Futurex';
  if (text === 'sidequest') return 'SideQuest';
  if (text.includes('futurex')) return 'Futurex';
  if (text.includes('sidequest')) return 'SideQuest';
  return null;
}

function inferEventMetaFromName(name) {
  if (typeof name !== 'string') return { place: null, type: null };
  const text = name.toLowerCase();
  return {
    place: normalizePlace(text),
    type: normalizeEventType(text),
  };
}

function ensureEventMetadata(event) {
  const inferred = inferEventMetaFromName(event.name);
  const place = normalizePlace(event.place ?? event.club ?? event.host ?? '') ?? inferred.place;
  const type = normalizeEventType(event.type ?? event.eventType ?? '') ?? inferred.type;

  if (place && type) {
    event.place = place;
    event.type = type;
  }

  if (typeof event.name !== 'string' || event.name.trim() === '') {
    if (place && type) {
      event.name = `${place} ${type}`;
    }
  }

  return event;
}

function addAlias(aliasToIds, alias, playerId) {
  if (!aliasToIds.has(alias)) {
    aliasToIds.set(alias, new Set([playerId]));
    return;
  }
  aliasToIds.get(alias).add(playerId);
}

function isTemporaryPlayerId(value) {
  return typeof value === 'string' && (/^player-[a-z0-9-]+$/i.test(value) || value.toLowerCase() === 'auto');
}

const STANDINGS_ONLY_HINT = 'Only standings are tracked: rank, player, deck, points and match.';

// Drafts in the old format may carry fields without data (mode "standingsOnly", empty rounds,
// localId labels); they are dropped. Round results and game records are an error.
function dropLegacyFields(event) {
  if (event.mode !== undefined) {
    if (event.mode !== 'standingsOnly') {
      throw new Error(`Round-by-round events are not supported (mode "${event.mode}"). ${STANDINGS_ONLY_HINT}`);
    }
    delete event.mode;
  }
  if (event.rounds !== undefined) {
    throw new Error(`Round results are not supported. ${STANDINGS_ONLY_HINT}`);
  }
  for (const [index, standing] of (event.standings ?? []).entries()) {
    if (Array.isArray(standing.rounds) && standing.rounds.length === 0) delete standing.rounds;
    if (standing.rounds !== undefined) {
      throw new Error(`Round results are not supported (standings[${index}].rounds). ${STANDINGS_ONLY_HINT}`);
    }
    if (standing.game !== undefined) {
      throw new Error(`Game records are not supported (standings[${index}].game). ${STANDINGS_ONLY_HINT}`);
    }
    delete standing.localId;
  }
}

// Fills fields that event files may omit: name ("<place> <type>").
export function applyEventDefaults(event) {
  const result = structuredClone(event);
  ensureEventMetadata(result);
  return result;
}

// Resolves players and decks against the registries (data/players.json, data/decks.json) and
// returns the normalized event plus entries missing from them: { event, newPlayers, newDecks }.
export function normalizeIncomingEvent(incomingEvent, players, decks) {
  const normalized = structuredClone(incomingEvent);
  const knownPlayers = buildKnownPlayers(players);
  const newPlayers = [];
  const newDecks = [];
  ensureEventMetadata(normalized);
  dropLegacyFields(normalized);

  const standings = normalized.standings ?? [];

  for (const [index, standing] of standings.entries()) {
    const hint = `standings[${index}].deck`;
    const name = String(standing.deck?.name ?? '').trim();
    const typedColors = String(standing.deck?.colors ?? '').trim();
    if (!name) {
      throw new Error(`Missing deck name at ${hint}.`);
    }
    let deck = resolveDeck(name, buildKnownDecks([...decks, ...newDecks]));
    if (!deck) {
      if (!typedColors) {
        throw new Error(`New deck "${name}" at ${hint} needs colors.`);
      }
      deck = newDeck(name, typedColors, [...decks, ...newDecks]);
      newDecks.push(deck);
    } else if (typedColors && typedColors !== deck.colors) {
      console.warn(`Warning: deck "${deck.name}" at ${hint} has colors ${typedColors}; using ${deck.colors} from data/decks.json.`);
    }
    standing.deck = { name: deck.name, colors: deck.colors };
  }

  for (const [index, standing] of standings.entries()) {
    const originalId = standing.playerId;
    const normalizedPlayerName = normalizeText(standing.playerName);
    const ref = typeof standing.playerRef === 'string' ? standing.playerRef : null;
    const playerHint = `standings[${index}]`;

    if (typeof originalId === 'string' && !isTemporaryPlayerId(originalId)) {
      if (!knownPlayers.idToName.has(originalId)) {
        throw new Error(`Unknown playerId "${originalId}" at ${playerHint}. Use playerRef or playerName instead.`);
      }
      standing.playerId = originalId;
      if (typeof standing.playerName !== 'string' || standing.playerName.trim() === '') {
        standing.playerName = knownPlayers.idToName.get(originalId);
      }
    } else {
      const resolvedByRef = resolvePlayerReference(ref, knownPlayers, `${playerHint}.playerRef`);
      if (resolvedByRef) {
        standing.playerId = resolvedByRef.playerId;
        if (typeof standing.playerName !== 'string' || standing.playerName.trim() === '') {
          standing.playerName = resolvedByRef.playerName;
        }
      } else if (normalizedPlayerName && knownPlayers.nameToId.has(normalizedPlayerName)) {
        const existingId = knownPlayers.nameToId.get(normalizedPlayerName);
        standing.playerId = existingId;
        if (typeof standing.playerName !== 'string' || standing.playerName.trim() === '') {
          standing.playerName = knownPlayers.idToName.get(existingId);
        }
      } else {
        if (!normalizedPlayerName) {
          throw new Error(`Cannot resolve player at ${playerHint}. Provide playerRef for a known player or playerName for a new one.`);
        }
        const generated = playerIdFromName(standing.playerName, knownPlayers.idToName.keys());
        standing.playerId = generated;
        newPlayers.push({ id: generated, name: standing.playerName.trim() });
        if (isTruncatedName(standing.playerName)) {
          console.warn(`Warning: new player name "${standing.playerName}" at ${playerHint} looks truncated. Check it is not an existing player.`);
        }
      }
    }

    if (typeof standing.playerName !== 'string' || standing.playerName.trim() === '') {
      const knownName = knownPlayers.idToName.get(standing.playerId);
      if (knownName) {
        standing.playerName = knownName;
      }
    }

    if (typeof standing.playerName !== 'string' || standing.playerName.trim() === '') {
      throw new Error(`Cannot resolve player name at ${playerHint}. Provide playerName for new players.`);
    }

    const resolvedName = normalizeText(standing.playerName);
    if (resolvedName) {
      if (!knownPlayers.nameToId.has(resolvedName)) {
        knownPlayers.nameToId.set(resolvedName, standing.playerId);
      }
      if (!knownPlayers.idToName.has(standing.playerId)) {
        knownPlayers.idToName.set(standing.playerId, standing.playerName);
      }
      for (const alias of aliasesFromName(standing.playerName)) {
        addAlias(knownPlayers.aliasToIds, alias, standing.playerId);
      }
    }
  }

  return { event: normalized, newPlayers, newDecks };
}

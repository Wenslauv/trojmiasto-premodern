import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { CARD_ORIGINALS_DIR, CARD_SEPIA_DIR, cardId, cardImagePaths, loadCards, saveCards } from './lib/cards.mjs';
import { loadDecks } from './lib/decks.mjs';
import { toSepia } from './lib/sepia.mjs';

// Downloads the art of every card mentioned in data/decks.json from Scryfall and makes sepia
// copies for the site. Only what is missing is fetched:
//   public/resources/cards/original/<id>.jpg   art crop as downloaded
//   public/resources/cards/sepia/<id>.jpg      scaled down and toned, shown on the site
// The earliest English paper printing is used. To pick another one, set its "scryfallId" in
// data/cards.json, delete the original and run the script again.
// With --sepia all sepia copies are rebuilt from the originals.

const root = process.cwd();
const HEADERS = { 'User-Agent': 'fetch-cards/1.0', Accept: 'application/json;q=0.9,*/*;q=0.8' };
const SEPIA_WIDTH = 440;
const SEPIA_QUALITY = 60;

async function request(url) {
  // Scryfall asks for no more than 10 requests per second.
  await new Promise((resolve) => setTimeout(resolve, 200));
  const response = await fetch(url, { headers: HEADERS });
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  return response;
}

async function exists(file) {
  return access(file).then(
    () => true,
    () => false,
  );
}

async function findPrinting(name, scryfallId) {
  if (scryfallId) return (await request(`https://api.scryfall.com/cards/${scryfallId}`)).json();
  const query = `!"${name}" game:paper lang:en -is:promo -st:memorabilia`;
  const params = new URLSearchParams({ q: query, unique: 'prints', order: 'released', dir: 'asc' });
  const { data } = await (await request(`https://api.scryfall.com/cards/search?${params}`)).json();
  return data.find((card) => card.image_status === 'highres_scan') ?? data[0];
}

async function main() {
  const rebuildSepia = process.argv.includes('--sepia');
  const names = new Set((await loadDecks(root)).flatMap((deck) => (deck.card ? [deck.card] : [])));
  const known = new Map((await loadCards(root)).map((card) => [card.id, card]));
  await mkdir(path.resolve(root, CARD_ORIGINALS_DIR), { recursive: true });
  await mkdir(path.resolve(root, CARD_SEPIA_DIR), { recursive: true });

  const cards = [];
  for (const name of names) {
    const id = cardId(name);
    const files = cardImagePaths(root, id);
    let card = known.get(id);

    const download = !card || !(await exists(files.original));
    if (download) {
      const printing = await findPrinting(name, card?.scryfallId);
      const art = printing.image_uris?.art_crop ?? printing.card_faces?.[0]?.image_uris?.art_crop;
      if (!art) throw new Error(`No art crop for "${name}".`);
      await writeFile(files.original, Buffer.from(await (await request(art)).arrayBuffer()));
      card = { ...card, id, name: printing.name, artist: printing.artist, set: printing.set, scryfallId: printing.id };
      console.log(`${name}: ${printing.set_name} (${printing.released_at.slice(0, 4)}), ${printing.artist}`);
    }
    if (download || rebuildSepia || !(await exists(files.sepia))) {
      await writeFile(files.sepia, toSepia(await readFile(files.original), SEPIA_WIDTH, SEPIA_QUALITY));
    }
    cards.push(card);
  }

  await saveCards(root, cards);
  console.log(`Cards: ${cards.length}.`);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});

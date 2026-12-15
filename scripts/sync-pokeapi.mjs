import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUTPUT_PATH = path.resolve(__dirname, '../src/data/species.json');

const DEX_IDS = [...Array.from({ length: 151 }, (_, i) => i + 1), 206];
const STAT_MAP = {
  hp: 'hp',
  attack: 'atk',
  defense: 'def',
  'special-attack': 'spa',
  'special-defense': 'spd',
  speed: 'spe',
};
const STAT_KEYS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];

const DISPLAY_NAME_OVERRIDES = {
  'nidoran-f': 'Nidoran♀',
  'nidoran-m': 'Nidoran♂',
  farfetchd: "Farfetch'd",
  'mr-mime': 'Mr. Mime',
};

function formatDisplayName(slug) {
  if (DISPLAY_NAME_OVERRIDES[slug]) {
    return DISPLAY_NAME_OVERRIDES[slug];
  }
  return slug
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

async function fetchJsonWithRetry(url, retries = 2) {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: { Accept: 'application/json' },
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status} al consultar ${url}`);
      }
      return await response.json();
    } catch (error) {
      lastError = error;
      if (attempt < retries) {
        await new Promise((resolve) => setTimeout(resolve, 400 * (attempt + 1)));
      }
    }
  }
  throw lastError;
}

async function fetchSpecies(dexNumber) {
  const data = await fetchJsonWithRetry(`https://pokeapi.co/api/v2/pokemon/${dexNumber}`);
  const evYield = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
  const baseStats = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };

  for (const entry of data.stats ?? []) {
    const key = STAT_MAP[entry.stat?.name];
    if (!key) continue;
    evYield[key] = Number(entry.effort ?? 0);
    baseStats[key] = Number(entry.base_stat ?? 0);
  }

  const slug = data.name;
  const displayName = formatDisplayName(slug);
  const types = (data.types ?? [])
    .slice()
    .sort((a, b) => a.slot - b.slot)
    .map((t) => t.type?.name)
    .filter(Boolean);

  return {
    dexNumber,
    slug,
    nameEs: displayName,
    nameEn: displayName,
    types,
    evYield,
    baseStats,
  };
}

async function main() {
  let previousList = [];
  try {
    const rawPrev = await fs.readFile(OUTPUT_PATH, 'utf8');
    previousList = JSON.parse(rawPrev);
  } catch {
    previousList = [];
  }
  const previousByDex = new Map(previousList.map((item) => [item.dexNumber, item]));

  console.log(`Consultando PokéAPI v2 para ${DEX_IDS.length} especies...`);
  const results = [];
  const batchSize = 10;

  for (let i = 0; i < DEX_IDS.length; i += batchSize) {
    const batch = DEX_IDS.slice(i, i + batchSize);
    const batchResults = await Promise.all(batch.map((id) => fetchSpecies(id)));
    results.push(...batchResults);
  }

  results.sort((a, b) => {
    if (a.dexNumber === 206) return 1;
    if (b.dexNumber === 206) return -1;
    return a.dexNumber - b.dexNumber;
  });

  const evDiffs = [];
  for (const current of results) {
    const prev = previousByDex.get(current.dexNumber);
    if (!prev) continue;
    const changedStats = STAT_KEYS.filter(
      (k) => (prev.evYield?.[k] ?? 0) !== (current.evYield[k] ?? 0)
    );
    if (changedStats.length > 0) {
      evDiffs.push({
        dexNumber: current.dexNumber,
        name: current.nameEs,
        before: prev.evYield,
        after: current.evYield,
      });
    }
  }

  await fs.writeFile(OUTPUT_PATH, `${JSON.stringify(results, null, 2)}\n`, 'utf8');

  console.log(`Sincronizadas ${results.length} especies en ${OUTPUT_PATH}`);
  if (evDiffs.length === 0) {
    console.log('Sin diferencias en evYield respecto a la versión anterior.');
  } else {
    console.log(`Diferencias corregidas en evYield (${evDiffs.length}):`);
    for (const diff of evDiffs) {
      console.log(
        `  #${diff.dexNumber} ${diff.name}: antes=${JSON.stringify(diff.before)} -> ahora=${JSON.stringify(diff.after)}`
      );
    }
  }
}

main().catch((err) => {
  console.error('Error al sincronizar con PokéAPI:', err);
  process.exit(1);
});

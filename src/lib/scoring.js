export const RARITY_WEIGHTS = {
  1: 1,
  2: 3,
  3: 5,
  4: 10,
};

export const CONTINENT_KEYS = [
  { key: 'Europa', short: 'EUR' },
  { key: 'Asia', short: 'ASI' },
  { key: 'Africa', short: 'AFR' },
  { key: 'Nord America', short: 'NAM' },
  { key: 'Sud America', short: 'SAM' },
  { key: 'Oceania', short: 'OCE' },
];

export function extractStoragePath(fotoUrl) {
  if (!fotoUrl) return null;
  const marker = '/copertine/';
  const idx = fotoUrl.indexOf(marker);
  if (idx === -1) return null;
  return decodeURIComponent(fotoUrl.slice(idx + marker.length).split('?')[0]);
}

export function buildPlayerRankings(profiles, allCollections) {
  const byUser = new Map();

  profiles.forEach((profile) => {
    byUser.set(profile.id, {
      id: profile.id,
      username: profile.username || 'Giocatore',
      score: 0,
      count: 0,
      uniquePassports: new Set(),
      continents: {
        Europa: 0,
        Asia: 0,
        Africa: 0,
        'Nord America': 0,
        'Sud America': 0,
        Oceania: 0,
      },
    });
  });

  allCollections.forEach((entry) => {
    let player = byUser.get(entry.user_id);
    if (!player) {
      player = {
        id: entry.user_id,
        username: 'Giocatore',
        score: 0,
        count: 0,
        uniquePassports: new Set(),
        continents: {
          Europa: 0,
          Asia: 0,
          Africa: 0,
          'Nord America': 0,
          'Sud America': 0,
          Oceania: 0,
        },
      };
      byUser.set(entry.user_id, player);
    }

    if (entry.passport_id && player.uniquePassports.has(entry.passport_id)) return;
    if (entry.passport_id) player.uniquePassports.add(entry.passport_id);

    const meta = entry.catalogo_master || {};
    const rarita = Math.max(1, Math.min(4, Number(meta.rarita || 1)));
    player.score += RARITY_WEIGHTS[rarita] || 1;
    player.count += 1;

    if (meta.continente && Object.prototype.hasOwnProperty.call(player.continents, meta.continente)) {
      player.continents[meta.continente] += 1;
    }
  });

  return Array.from(byUser.values());
}

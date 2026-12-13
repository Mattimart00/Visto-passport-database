const ALL_CONTINENTS = [
  'Europa',
  'Asia',
  'Africa',
  'Nord America',
  'Sud America',
  'Oceania',
];

export const ACHIEVEMENT_DEFINITIONS = [
  {
    id: 'primo_timbro',
    title: 'Primo Timbro',
    description: 'Almeno 1 passaporto in collezione.',
    titleKey: 'achPrimoTimbroTitle',
    descKey: 'achPrimoTimbroDesc',
    iconKey: 'stamp',
  },
  {
    id: 'collezionista_seriale',
    title: 'Collezionista Seriale',
    description: 'Almeno 10 passaporti in collezione.',
    titleKey: 'achCollezionistaSerialeTitle',
    descKey: 'achCollezionistaSerialeDesc',
    iconKey: 'layers',
  },
  {
    id: 'giro_del_mondo',
    title: 'Giro del Mondo',
    description: 'Almeno 1 passaporto per ciascuno dei 6 continenti.',
    titleKey: 'achGiroDelMondoTitle',
    descKey: 'achGiroDelMondoDesc',
    iconKey: 'globe',
  },
  {
    id: 'cacciatore_elite',
    title: "Cacciatore d'Élite",
    description: 'Almeno 3 passaporti di rarità 4 stelle.',
    titleKey: 'achCacciatoreEliteTitle',
    descKey: 'achCacciatoreEliteDesc',
    iconKey: 'crown',
  },
  {
    id: 'egemonia_europea',
    title: 'Egemonia Europea',
    description: 'Almeno 10 passaporti del continente Europa.',
    titleKey: 'achEgemoniaEuropeaTitle',
    descKey: 'achEgemoniaEuropeaDesc',
    iconKey: 'flag',
  },
  {
    id: 'pioniere',
    title: 'Pioniere',
    description: 'Primo giocatore in classifica a registrare almeno 3 Stati diversi.',
    titleKey: 'achPioniereTitle',
    descKey: 'achPioniereDesc',
    iconKey: 'compass',
  },
];

export function computeUserAchievements(userId, allCollections = []) {
  if (!userId) {
    return ACHIEVEMENT_DEFINITIONS.map((def) => ({ ...def, unlocked: false }));
  }

  const earliestByPassport = new Map();
  const userEntriesByPassport = new Map();

  for (const entry of allCollections) {
    if (!entry?.passport_id || !entry?.user_id) continue;

    if (entry.created_at) {
      const ts = new Date(entry.created_at).getTime();
      if (!Number.isNaN(ts)) {
        const currentEarliest = earliestByPassport.get(entry.passport_id);
        if (!currentEarliest || ts < currentEarliest.ts) {
          earliestByPassport.set(entry.passport_id, { userId: entry.user_id, ts });
        }
      }
    }

    if (entry.user_id === userId && !userEntriesByPassport.has(entry.passport_id)) {
      userEntriesByPassport.set(entry.passport_id, entry);
    }
  }

  const uniqueEntries = Array.from(userEntriesByPassport.values());
  const totalPassports = uniqueEntries.length;
  const continents = new Set();
  let fourStarCount = 0;
  let europeCount = 0;

  for (const entry of uniqueEntries) {
    const meta = entry.catalogo_master || {};
    if (meta.continente) {
      continents.add(meta.continente);
      if (meta.continente === 'Europa') europeCount += 1;
    }
    if (Number(meta.rarita) === 4) {
      fourStarCount += 1;
    }
  }

  let firstCaptureCount = 0;
  for (const winner of earliestByPassport.values()) {
    if (winner.userId === userId) firstCaptureCount += 1;
  }

  const unlockedMap = {
    primo_timbro: totalPassports >= 1,
    collezionista_seriale: totalPassports >= 10,
    giro_del_mondo: ALL_CONTINENTS.every((c) => continents.has(c)),
    cacciatore_elite: fourStarCount >= 3,
    egemonia_europea: europeCount >= 10,
    pioniere: firstCaptureCount >= 3,
  };

  return ACHIEVEMENT_DEFINITIONS.map((def) => ({
    ...def,
    unlocked: Boolean(unlockedMap[def.id]),
  }));
}

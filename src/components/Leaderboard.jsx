import { useMemo, useState } from 'react';
import { ChevronRight, Trophy } from 'lucide-react';
import { buildPlayerRankings, CONTINENT_KEYS } from '../lib/scoring';
import { useLanguage } from '../lib/i18n';
import FriendCollectionModal from './FriendCollectionModal';

export default function Leaderboard({ profiles, allCollections, catalog, currentUserId, loading }) {
  const { language, t, translateContinent } = useLanguage();
  const [rankingMode, setRankingMode] = useState('points');
  const [selectedPlayer, setSelectedPlayer] = useState(null);

  const rankings = useMemo(() => {
    const players = buildPlayerRankings(profiles, allCollections);
    return players.sort((a, b) => {
      if (rankingMode === 'count') {
        if (b.count !== a.count) return b.count - a.count;
        if (b.score !== a.score) return b.score - a.score;
      } else {
        if (b.score !== a.score) return b.score - a.score;
        if (b.count !== a.count) return b.count - a.count;
      }
      return a.username.localeCompare(b.username, language);
    });
  }, [profiles, allCollections, rankingMode, language]);

  const myOwnedPassportIds = useMemo(() => {
    const set = new Set();
    allCollections.forEach((item) => {
      if (item.user_id === currentUserId && item.passport_id) {
        set.add(item.passport_id);
      }
    });
    return set;
  }, [allCollections, currentUserId]);

  return (
    <div className="flex flex-col gap-gutter-lg">
      <section className="w-full bg-surface-container-low border border-outline-variant rounded p-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h2 className="font-headline text-headline-md text-on-surface flex items-center gap-gutter-sm">
            <Trophy className="w-5 h-5 text-primary" aria-hidden="true" />
            <span>{t('tabLeaderboard')}</span>
          </h2>
          <p className="font-body text-body-sm text-on-surface-variant">{t('leaderboardHint')}</p>
        </div>

        <div role="group" aria-label={t('sort')} className="w-full sm:w-auto inline-flex p-1 rounded-sm bg-surface-container-lowest border border-outline-variant">
          <button
            type="button"
            onClick={() => setRankingMode('points')}
            aria-pressed={rankingMode === 'points'}
            className={`flex-1 sm:flex-none px-gutter-md py-gutter-xs min-h-[40px] sm:min-h-[36px] rounded-sm font-label text-label-sm transition-colors duration-state-change ease-state-change whitespace-nowrap ${
              rankingMode === 'points' ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            {t('rankPoints')}
          </button>
          <button
            type="button"
            onClick={() => setRankingMode('count')}
            aria-pressed={rankingMode === 'count'}
            className={`flex-1 sm:flex-none px-gutter-md py-gutter-xs min-h-[40px] sm:min-h-[36px] rounded-sm font-label text-label-sm transition-colors duration-state-change ease-state-change whitespace-nowrap ${
              rankingMode === 'count' ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            {t('rankCount')}
          </button>
        </div>
      </section>

      {loading ? (
        <div className="flex flex-col gap-gutter-sm">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-24 bg-surface-container-low border border-outline-variant rounded animate-pulse" />
          ))}
        </div>
      ) : rankings.length === 0 ? (
        <div className="w-full bg-surface-container-low border border-outline-variant rounded p-gutter-xl text-center">
          <p className="font-title text-title-md text-on-surface">{t('noPlayers')}</p>
          <p className="font-body text-body-sm text-on-surface-variant mt-gutter-xs">{t('noPlayersHint')}</p>
        </div>
      ) : (
        <section aria-label={t('tabLeaderboard')} className="flex flex-col gap-gutter-sm">
          {rankings.map((player, index) => {
            const isMe = player.id === currentUserId;
            return (
              <button
                key={player.id}
                type="button"
                onClick={() => setSelectedPlayer(player)}
                className={`w-full text-left border rounded p-gutter-md flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-md transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  isMe
                    ? 'bg-surface-container border-primary'
                    : 'bg-surface-container-low border-outline-variant hover:border-outline hover:bg-surface-container'
                }`}
              >
                <div className="flex items-center gap-gutter-md min-w-0">
                  <span className={`font-mono text-title-md tabular-nums w-10 shrink-0 ${index === 0 ? 'text-primary' : 'text-outline'}`}>
                    #{index + 1}
                  </span>
                  <div className="flex flex-col gap-gutter-xs min-w-0">
                    <div className="flex items-center gap-gutter-sm">
                      <span className="font-title text-title-md text-on-surface truncate">{player.username}</span>
                      {isMe && <span className="font-mono text-mono-sm text-primary uppercase shrink-0">{t('youTag')}</span>}
                    </div>
                    <div className="flex items-center gap-gutter-md font-mono text-mono-sm text-on-surface-variant tabular-nums">
                      <span>{player.score} pt</span>
                      <span aria-hidden="true">·</span>
                      <span>{player.count} {player.count === 1 ? t('passportSingular') : t('passportPlural')}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between lg:justify-end gap-gutter-md">
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-gutter-sm">
                    {CONTINENT_KEYS.map(({ key, short }) => (
                      <div key={key} title={translateContinent(key)} className="px-gutter-sm py-1 rounded-sm bg-surface-container-lowest border border-outline-variant flex items-center justify-between gap-gutter-xs">
                        <span className="font-mono text-[11px] text-outline">{short}</span>
                        <span className="font-mono text-mono-sm text-on-surface tabular-nums">{player.continents[key] || 0}</span>
                      </div>
                    ))}
                  </div>
                  <ChevronRight className="w-5 h-5 text-outline shrink-0" aria-hidden="true" />
                </div>
              </button>
            );
          })}
        </section>
      )}

      {selectedPlayer && (
        <FriendCollectionModal
          player={selectedPlayer}
          allCollections={allCollections}
          catalog={catalog}
          myOwnedPassportIds={myOwnedPassportIds}
          currentUserId={currentUserId}
          onClose={() => setSelectedPlayer(null)}
        />
      )}
    </div>
  );
}

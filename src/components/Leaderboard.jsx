import { useMemo, useState } from 'react';
import { BookOpen, ChevronRight, Clock, Trophy } from 'lucide-react';
import { buildPlayerRankings, CONTINENT_KEYS } from '../lib/scoring';
import { useLanguage } from '../lib/i18n';
import { computeUserAchievements } from '../utils/achievements';
import { AchievementIcon } from './AchievementsBar';
import FriendCollectionModal from './FriendCollectionModal';
import LightboxModal from './LightboxModal';
import CountryFlag from './CountryFlag';

function formatRelativeTime(isoString, language) {
  if (!isoString) return '';
  const ts = new Date(isoString).getTime();
  if (Number.isNaN(ts)) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  const isEn = language === 'en';

  if (diffSec < 60) return isEn ? 'just now' : 'adesso';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return isEn ? `${diffMin} min ago` : `${diffMin} min fa`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) {
    return isEn
      ? `${diffHours} ${diffHours === 1 ? 'hr' : 'hrs'} ago`
      : `${diffHours} ${diffHours === 1 ? 'ora' : 'ore'} fa`;
  }
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) {
    return isEn
      ? `${diffDays} ${diffDays === 1 ? 'day' : 'days'} ago`
      : `${diffDays} ${diffDays === 1 ? 'giorno' : 'giorni'} fa`;
  }
  const diffMonths = Math.floor(diffDays / 30);
  if (diffMonths < 12) {
    return isEn
      ? `${diffMonths} ${diffMonths === 1 ? 'mo' : 'mos'} ago`
      : `${diffMonths} ${diffMonths === 1 ? 'mese' : 'mesi'} fa`;
  }
  const diffYears = Math.floor(diffMonths / 12);
  return isEn
    ? `${diffYears} ${diffYears === 1 ? 'yr' : 'yrs'} ago`
    : `${diffYears} ${diffYears === 1 ? 'anno' : 'anni'} fa`;
}

export default function Leaderboard({ profiles, allCollections, catalog, currentUserId, loading }) {
  const { language, t, translateContinent } = useLanguage();
  const [rankingMode, setRankingMode] = useState('points');
  const [selectedPlayer, setSelectedPlayer] = useState(null);
  const [lightboxEntry, setLightboxEntry] = useState(null);

  const profilesMap = useMemo(
    () => new Map(profiles.map((p) => [p.id, p.username || 'Giocatore'])),
    [profiles]
  );

  const recentCaptures = useMemo(() => {
    return [...allCollections]
      .filter((entry) => entry?.created_at)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, 5);
  }, [allCollections]);

  const rankings = useMemo(() => {
    const players = buildPlayerRankings(profiles, allCollections).map((player) => ({
      ...player,
      unlockedBadges: computeUserAchievements(player.id, allCollections).filter((b) => b.unlocked),
    }));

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
      {!loading && recentCaptures.length > 0 && (
        <section aria-label={t('recentCapturesTitle')} className="w-full bg-surface-container-low theme-glass-panel border border-outline-variant rounded overflow-hidden">
          <div className="px-gutter-md py-gutter-sm border-b border-outline-variant flex items-center justify-between gap-gutter-sm">
            <h2 className="font-title text-title-md text-on-surface flex items-center gap-gutter-xs">
              <Clock className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
              <span>{t('recentCapturesTitle')}</span>
            </h2>
            <span className="font-mono text-mono-sm text-outline tabular-nums">
              {recentCaptures.length} {t('recentCountLabel')}
            </span>
          </div>

          <ul className="divide-y divide-outline-variant">
            {recentCaptures.map((entry) => {
              const meta = entry.catalogo_master || {};
              const ownerName = profilesMap.get(entry.user_id) || 'Giocatore';
              const countryName = meta.paese || 'Passaporto';
              const rarita = Math.max(1, Math.min(4, Number(meta.rarita || 1)));
              const relTime = formatRelativeTime(entry.created_at, language);

              return (
                <li key={entry.id}>
                  <button
                    type="button"
                    onClick={() => setLightboxEntry({ item: entry, ownerUsername: ownerName })}
                    className="w-full px-gutter-md py-gutter-sm min-h-[48px] flex items-center justify-between gap-gutter-md text-left hover:bg-surface-container transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
                  >
                    <div className="flex items-center gap-gutter-sm min-w-0">
                      <div className="w-7 aspect-[88/125] rounded-sm overflow-hidden bg-surface-container-lowest border border-outline-variant flex items-center justify-center shrink-0">
                        {entry.foto_url ? (
                          <img
                            src={entry.foto_url}
                            alt={countryName}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <BookOpen className="w-3.5 h-3.5 text-outline" aria-hidden="true" />
                        )}
                      </div>
                      <p className="font-body text-body-sm text-on-surface flex items-center gap-1.5 flex-wrap min-w-0">
                        <strong className="font-semibold text-on-surface">{ownerName}</strong>
                        <span className="text-on-surface-variant">{t('capturedVerb')}</span>
                        <span className="inline-flex items-center gap-1 font-semibold text-primary">
                          <CountryFlag isoCode={meta.codice_iso} />
                          <span>{countryName}</span>
                        </span>
                        <span className="font-mono text-mono-sm text-outline">({rarita}★)</span>
                      </p>
                    </div>
                    <span className="font-mono text-mono-sm text-outline whitespace-nowrap shrink-0 tabular-nums">
                      {relTime}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className="w-full bg-surface-container-low theme-glass-panel border border-outline-variant rounded p-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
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
                    ? 'bg-surface-container theme-glass-panel border-primary'
                    : 'bg-surface-container-low theme-glass-panel border-outline-variant hover:border-outline hover:bg-surface-container'
                }`}
              >
                <div className="flex items-center gap-gutter-md min-w-0">
                  <span className={`font-mono text-title-md tabular-nums w-10 shrink-0 ${index === 0 ? 'text-primary' : 'text-outline'}`}>
                    #{index + 1}
                  </span>
                  <div className="flex flex-col gap-gutter-xs min-w-0">
                    <div className="flex flex-wrap items-center gap-gutter-sm">
                      <span className="font-title text-title-md text-on-surface truncate">{player.username}</span>
                      {isMe && <span className="font-mono text-mono-sm text-primary uppercase shrink-0">{t('youTag')}</span>}
                      {player.unlockedBadges.length > 0 && (
                        <span className="inline-flex items-center gap-1 shrink-0" aria-label={`${player.unlockedBadges.length} ${t('unlockedBadgesLabel')}`}>
                          {player.unlockedBadges.map((badge) => (
                            <span key={badge.id} title={`${t(badge.titleKey)} — ${t(badge.descKey)}`} className="gold-badge-icon">
                              <AchievementIcon iconKey={badge.iconKey} className="w-3.5 h-3.5" />
                            </span>
                          ))}
                        </span>
                      )}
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
                      <div key={key} data-continent={key} title={translateContinent(key)} className="continent-badge px-gutter-sm py-1 rounded-sm bg-surface-container-lowest border border-outline-variant flex items-center justify-between gap-gutter-xs">
                        <span className="font-mono text-[11px] opacity-80">{short}</span>
                        <span className="font-mono text-mono-sm tabular-nums">{player.continents[key] || 0}</span>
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
          profilesMap={profilesMap}
          myOwnedPassportIds={myOwnedPassportIds}
          currentUserId={currentUserId}
          onClose={() => setSelectedPlayer(null)}
        />
      )}

      <LightboxModal
        item={lightboxEntry?.item || null}
        ownerUsername={lightboxEntry?.ownerUsername}
        onClose={() => setLightboxEntry(null)}
      />
    </div>
  );
}

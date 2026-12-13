import { useMemo, useState } from 'react';
import { Award, ChevronDown, Compass, Crown, Flag, Globe, Layers, Stamp } from 'lucide-react';
import { useLanguage } from '../lib/i18n';
import { computeUserAchievements } from '../utils/achievements';

const ICON_MAP = {
  stamp: Stamp,
  layers: Layers,
  globe: Globe,
  crown: Crown,
  flag: Flag,
  compass: Compass,
};

export function AchievementIcon({ iconKey, className = 'w-4 h-4' }) {
  const Icon = ICON_MAP[iconKey] || Award;
  return <Icon className={className} aria-hidden="true" />;
}

export default function AchievementsBar({ userId, allCollections }) {
  const { t } = useLanguage();
  const [expanded, setExpanded] = useState(true);

  const achievements = useMemo(
    () => computeUserAchievements(userId, allCollections),
    [userId, allCollections]
  );

  const unlockedList = useMemo(
    () => achievements.filter((badge) => badge.unlocked),
    [achievements]
  );

  return (
    <section
      aria-label={t('achievementsTitle')}
      className="w-full bg-surface-container-low border border-outline-variant rounded overflow-hidden"
    >
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        className="w-full px-gutter-md py-gutter-sm min-h-[44px] flex items-center justify-between gap-gutter-md text-left hover:bg-surface-container transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
      >
        <div className="flex items-center gap-gutter-sm min-w-0">
          <Award className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
          <span className="font-title text-title-md text-on-surface truncate">
            {t('achievementsTitle')} ({unlockedList.length}/{achievements.length})
          </span>
        </div>

        <div className="flex items-center gap-gutter-sm shrink-0">
          {!expanded && unlockedList.length > 0 && (
            <div className="flex items-center gap-1.5">
              {unlockedList.map((badge) => (
                <span key={badge.id} title={`${t(badge.titleKey)} — ${t(badge.descKey)}`} className="text-amber-400">
                  <AchievementIcon iconKey={badge.iconKey} className="w-4 h-4" />
                </span>
              ))}
            </div>
          )}
          <ChevronDown
            className={`w-4 h-4 text-on-surface-variant transition-transform duration-150 ${expanded ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
        </div>
      </button>

      {expanded && (
        <div className="px-gutter-md pb-gutter-md pt-gutter-xs border-t border-outline-variant grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-sm">
          {achievements.map((badge) => {
            const title = t(badge.titleKey);
            const description = t(badge.descKey);
            return (
              <div
                key={badge.id}
                title={description}
                className={`px-gutter-sm py-gutter-sm rounded-sm border flex items-start gap-gutter-sm transition-colors duration-state-change ease-state-change ${
                  badge.unlocked
                    ? 'bg-amber-400/10 border-amber-400/50 text-on-surface'
                    : 'bg-surface-container-lowest border-outline-variant text-on-surface-variant opacity-60'
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-sm flex items-center justify-center shrink-0 border ${
                    badge.unlocked
                      ? 'bg-amber-400/15 border-amber-400/60 text-amber-400'
                      : 'bg-surface-container border-outline-variant text-outline'
                  }`}
                >
                  <AchievementIcon iconKey={badge.iconKey} className="w-4 h-4" />
                </div>
                <div className="flex flex-col gap-0.5 min-w-0">
                  <span
                    className={`font-label text-label-sm truncate ${
                      badge.unlocked ? 'text-amber-300' : 'text-on-surface-variant'
                    }`}
                  >
                    {title}
                  </span>
                  <span className="font-body text-body-sm text-on-surface-variant leading-snug">
                    {description}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

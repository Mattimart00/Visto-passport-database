import { useMemo, useState } from 'react';
import { ArrowUpDown, BookOpen, Camera, Search, Star, Trash2 } from 'lucide-react';
import { useLanguage } from '../lib/i18n';
import CountryFlag from './CountryFlag';

const DEFAULT_CONTINENTS = ['Africa', 'Asia', 'Europa', 'Nord America', 'Oceania', 'Sud America'];

export default function PassportGrid({
  items,
  catalog = [],
  loading = false,
  canDelete = false,
  onDeleteRequest,
  onReplaceRequest,
  onInspectItem,
  profilesMap,
  fallbackOwnerName,
  ownershipBadges,
  myOwnedPassportIds,
  showMissingOnly = false,
  onToggleMissingOnly,
  emptyTitle,
  emptySubtitle,
  emptyActionLabel,
  onEmptyAction,
}) {
  const { language, t, translateContinent } = useLanguage();
  const [searchQuery, setSearchQuery] = useState('');
  const [continentFilter, setContinentFilter] = useState('all');
  const [rarityFilter, setRarityFilter] = useState('all');
  const [sortMode, setSortMode] = useState('alpha');
  const [brokenImages, setBrokenImages] = useState({});

  const continentOptions = useMemo(() => {
    const set = new Set(DEFAULT_CONTINENTS);
    catalog.forEach((c) => c.continente && set.add(c.continente));
    items.forEach((item) => item.catalogo_master?.continente && set.add(item.catalogo_master.continente));
    return Array.from(set).sort((a, b) => translateContinent(a).localeCompare(translateContinent(b), language));
  }, [catalog, items, language, translateContinent]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items
      .filter((item) => {
        const meta = item.catalogo_master || {};
        const isMissing = !myOwnedPassportIds || !myOwnedPassportIds.has(item.passport_id);
        return (
          (!q || (meta.paese || '').toLowerCase().includes(q)) &&
          (continentFilter === 'all' || meta.continente === continentFilter) &&
          (rarityFilter === 'all' || String(meta.rarita) === rarityFilter) &&
          (!showMissingOnly || isMissing)
        );
      })
      .sort((a, b) => {
        const metaA = a.catalogo_master || {};
        const metaB = b.catalogo_master || {};
        if (sortMode === 'rarity') {
          const diff = Number(metaB.rarita || 0) - Number(metaA.rarita || 0);
          if (diff !== 0) return diff;
        }
        return (metaA.paese || '').localeCompare(metaB.paese || '', language);
      });
  }, [items, searchQuery, continentFilter, rarityFilter, sortMode, showMissingOnly, myOwnedPassportIds, language]);

  const hasActiveFilters = Boolean(searchQuery.trim() || continentFilter !== 'all' || rarityFilter !== 'all' || showMissingOnly);
  const resetFilters = () => {
    setSearchQuery('');
    setContinentFilter('all');
    setRarityFilter('all');
    if (showMissingOnly && onToggleMissingOnly) onToggleMissingOnly(false);
  };

  return (
    <div className="flex flex-col gap-gutter-lg">
      <section aria-label={t('searchCountry')} className="w-full bg-surface-container-low theme-glass-panel border border-outline-variant rounded p-gutter-md flex flex-col gap-gutter-md">
        <div className="grid grid-cols-2 md:grid-cols-12 gap-gutter-sm sm:gap-gutter-md items-end">
          <label className="col-span-2 md:col-span-5 flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-on-surface-variant">{t('searchCountry')}</span>
            <div className="relative flex items-center">
              <Search className="w-[18px] h-[18px] text-outline absolute left-3 pointer-events-none" aria-hidden="true" />
              <input type="search" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder={t('searchPlaceholder')} className="w-full min-h-11 md:min-h-10 pl-10 pr-gutter-md py-gutter-xs rounded-sm bg-surface-container-lowest border border-outline-variant text-on-surface placeholder:text-outline font-body text-body-md transition-colors duration-state-change ease-state-change hover:border-outline focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none" />
            </div>
          </label>
          <label className="col-span-1 md:col-span-3 flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-on-surface-variant">{t('continent')}</span>
            <select value={continentFilter} onChange={(e) => setContinentFilter(e.target.value)} className="w-full min-h-11 md:min-h-10 px-gutter-sm sm:px-gutter-md py-gutter-xs rounded-sm bg-surface-container-lowest border border-outline-variant text-on-surface font-body text-body-md transition-colors duration-state-change ease-state-change hover:border-outline focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none">
              <option value="all">{t('allContinents')}</option>
              {continentOptions.map((c) => <option key={c} value={c}>{translateContinent(c)}</option>)}
            </select>
          </label>
          <label className="col-span-1 md:col-span-2 flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-on-surface-variant">{t('rarity')}</span>
            <select value={rarityFilter} onChange={(e) => setRarityFilter(e.target.value)} className="w-full min-h-11 md:min-h-10 px-gutter-sm sm:px-gutter-md py-gutter-xs rounded-sm bg-surface-container-lowest border border-outline-variant text-on-surface font-body text-body-md transition-colors duration-state-change ease-state-change hover:border-outline focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none">
              <option value="all">{t('allRarities')}</option>
              <option value="1">{t('star1')}</option>
              <option value="2">{t('star2')}</option>
              <option value="3">{t('star3')}</option>
              <option value="4">{t('star4')}</option>
            </select>
          </label>
          <div className="col-span-2 md:col-span-2 flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-on-surface-variant">{t('sort')}</span>
            <button type="button" onClick={() => setSortMode((p) => (p === 'alpha' ? 'rarity' : 'alpha'))} aria-pressed={sortMode === 'rarity'} className="w-full min-h-11 md:min-h-10 inline-flex items-center justify-between gap-gutter-xs px-gutter-md py-gutter-xs rounded-sm bg-surface-container-lowest text-on-surface border border-outline-variant font-label text-label-lg transition-colors duration-state-change ease-state-change hover:border-outline hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
              <span>{sortMode === 'alpha' ? t('sortAlpha') : t('sortRarity')}</span>
              <ArrowUpDown className="w-[18px] h-[18px] text-on-surface-variant" aria-hidden="true" />
            </button>
          </div>
        </div>
        {onToggleMissingOnly && (
          <div className="flex items-center justify-between pt-gutter-sm border-t border-outline-variant">
            <label className="inline-flex items-center gap-gutter-sm min-h-[44px] cursor-pointer select-none">
              <input type="checkbox" checked={showMissingOnly} onChange={(e) => onToggleMissingOnly(e.target.checked)} className="w-4 h-4 rounded-sm bg-surface-container-lowest border-outline-variant text-primary focus:ring-primary" />
              <span className="font-label text-label-sm text-on-surface">{t('missingOnly')}</span>
            </label>
          </div>
        )}
      </section>

      <div className="flex items-center justify-between border-b border-outline-variant pb-gutter-sm">
        <p className="font-body text-body-sm text-on-surface-variant">
          <span className="font-mono text-on-surface tabular-nums">{filteredItems.length}</span>{' '}
          {filteredItems.length === 1 ? t('passportSingular') : t('passportPlural')} {t('inCollection')}
        </p>
        <span className="font-mono text-mono-sm text-outline">{t('formatLabel')}</span>
      </div>

      {loading ? (
        <section className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-gutter-lg">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="bg-surface-container-low border border-outline-variant rounded overflow-hidden animate-pulse">
              <div className="w-full aspect-[4/5] bg-surface-container-lowest border-b border-outline-variant" />
              <div className="p-gutter-md flex flex-col gap-gutter-sm">
                <div className="h-5 w-2/3 bg-surface-container rounded-sm" />
                <div className="h-4 w-1/3 bg-surface-container rounded-sm" />
              </div>
            </div>
          ))}
        </section>
      ) : filteredItems.length > 0 ? (
        <section className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-gutter-lg">
          {filteredItems.map((item) => {
            const meta = item.catalogo_master || {};
            const rarita = Math.max(1, Math.min(4, Number(meta.rarita || 1)));
            const isMissingFromMe = Boolean(myOwnedPassportIds && !myOwnedPassportIds.has(item.passport_id));
            const socialText = ownershipBadges?.get(item.passport_id);

            const photographerName = profilesMap?.get(item.user_id) || fallbackOwnerName || 'Giocatore';

            return (
              <article key={item.id} className={`bg-surface-container-low theme-glass-panel border rounded overflow-hidden flex flex-col transition-colors duration-state-change ease-state-change ${isMissingFromMe ? 'border-primary' : 'border-outline-variant hover:border-outline'}`}>
                <div className="relative w-full aspect-[4/5] bg-surface-container-lowest border-b border-outline-variant overflow-hidden flex items-center justify-center">
                  {onInspectItem ? (
                    <button
                      type="button"
                      onClick={() => onInspectItem(item)}
                      aria-label={`${t('inspectPassport')} ${meta.paese || ''}`}
                      className="group w-full h-full flex items-center justify-center cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
                    >
                      {item.foto_url && !brokenImages[item.id] ? (
                        <img src={item.foto_url} alt={meta.paese || 'Passport'} referrerPolicy="no-referrer" onError={() => setBrokenImages((prev) => ({ ...prev, [item.id]: true }))} className="w-full h-full object-cover object-center transition-transform duration-150 group-hover:scale-[1.02]" />
                      ) : (
                        <div className="p-gutter-md flex flex-col items-center justify-center text-center gap-gutter-xs">
                          <BookOpen className="w-7 h-7 text-outline" aria-hidden="true" />
                          <span className="font-mono text-mono-sm text-outline">{meta.codice_iso || '4:5'}</span>
                        </div>
                      )}
                    </button>
                  ) : item.foto_url && !brokenImages[item.id] ? (
                    <img src={item.foto_url} alt={meta.paese || 'Passport'} referrerPolicy="no-referrer" onError={() => setBrokenImages((prev) => ({ ...prev, [item.id]: true }))} className="w-full h-full object-cover object-center" />
                  ) : (
                    <div className="p-gutter-md flex flex-col items-center justify-center text-center gap-gutter-xs">
                      <BookOpen className="w-7 h-7 text-outline" aria-hidden="true" />
                      <span className="font-mono text-mono-sm text-outline">{meta.codice_iso || '4:5'}</span>
                    </div>
                  )}
                  <span className="pointer-events-none absolute bottom-2 left-2 z-10 inline-flex items-center gap-1 max-w-[82%] px-2 py-0.5 rounded-full bg-black/65 border border-white/10 font-mono text-[11px] text-white truncate">
                    📸 {photographerName}
                  </span>
                  {canDelete && (onDeleteRequest || onReplaceRequest) && (
                    <div className="absolute top-2 right-2 z-10 flex items-center gap-1.5">
                      {onReplaceRequest && (
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); onReplaceRequest(item); }}
                          title={t('replacePhoto')}
                          aria-label={`${t('replacePhoto')} ${meta.paese || ''}`}
                          className="inline-flex items-center justify-center w-11 h-11 sm:w-9 sm:h-9 rounded-sm bg-black/65 border border-white/15 text-white hover:text-primary hover:border-primary transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        >
                          <Camera className="w-4 h-4" aria-hidden="true" />
                        </button>
                      )}
                      {onDeleteRequest && (
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); onDeleteRequest(item); }}
                          aria-label={`${t('delete')} ${meta.paese || ''}`}
                          className="inline-flex items-center justify-center w-11 h-11 sm:w-9 sm:h-9 rounded-sm bg-black/65 border border-white/15 text-white hover:text-error hover:border-error transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
                <div className="p-gutter-md flex flex-col gap-gutter-sm flex-1 justify-between">
                  <div className="flex items-start justify-between gap-gutter-sm">
                    <h2 className="font-title text-title-md text-on-surface flex items-center gap-gutter-xs min-w-0">
                      <CountryFlag isoCode={meta.codice_iso} />
                      <span className="truncate">{meta.paese || 'Passaporto'}</span>
                    </h2>
                    <span
                      data-continent={meta.continente || ''}
                      className="continent-badge px-gutter-sm py-0.5 rounded-sm bg-surface-container border border-outline-variant font-mono text-mono-sm text-on-surface-variant shrink-0"
                    >
                      {translateContinent(meta.continente)}
                    </span>
                  </div>
                  <div className="flex flex-col gap-gutter-xs pt-gutter-xs border-t border-outline-variant">
                    <div className="flex items-center justify-between gap-gutter-sm">
                      <div className="flex items-center gap-gutter-xs">
                        {[1, 2, 3, 4].map((star) => (
                          <Star key={star} className={`w-4 h-4 ${star <= rarita ? 'text-primary fill-primary' : 'text-outline-variant'}`} aria-hidden="true" />
                        ))}
                      </div>
                      {isMissingFromMe && <span className="font-mono text-mono-sm text-primary">{t('missingBadge')}</span>}
                    </div>
                    {socialText && <p className="font-body text-body-sm text-on-surface-variant truncate" title={socialText}>{socialText}</p>}
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      ) : (
        <div className="w-full bg-surface-container-low border border-outline-variant rounded p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
          <p className="font-title text-title-md text-on-surface">{items.length === 0 ? (emptyTitle || t('emptyMyTitle')) : t('emptySearchTitle')}</p>
          <p className="font-body text-body-sm text-on-surface-variant">{items.length === 0 ? (emptySubtitle || t('emptyMySubtitle')) : t('emptySearchSubtitle')}</p>
          {items.length === 0 && emptyActionLabel && onEmptyAction ? (
            <button type="button" onClick={onEmptyAction} className="mt-gutter-sm px-gutter-lg py-gutter-sm min-h-[40px] rounded-sm bg-primary text-on-primary font-label text-label-lg hover:bg-primary-container hover:text-on-primary-container">{emptyActionLabel}</button>
          ) : hasActiveFilters && (
            <button type="button" onClick={resetFilters} className="mt-gutter-sm px-gutter-lg py-gutter-sm min-h-[40px] rounded-sm bg-surface-container-lowest text-on-surface border border-outline-variant font-label text-label-lg hover:border-outline">{t('resetFilters')}</button>
          )}
        </div>
      )}
    </div>
  );
}

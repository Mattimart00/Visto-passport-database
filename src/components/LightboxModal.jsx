import { useEffect, useState } from 'react';
import { BookOpen, Star, X } from 'lucide-react';
import { useLanguage } from '../lib/i18n';

function formatExactDate(isoString, language) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat(language === 'en' ? 'en-US' : 'it-IT', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export default function LightboxModal({ item, ownerUsername, onClose }) {
  const { language, t, translateContinent } = useLanguage();
  const [imgBroken, setImgBroken] = useState(false);

  useEffect(() => {
    setImgBroken(false);
  }, [item?.id, item?.foto_url]);

  useEffect(() => {
    if (!item) return;
    const onEscape = (e) => {
      if (e.key === 'Escape') {
        e.stopImmediatePropagation();
        onClose();
      }
    };
    document.addEventListener('keydown', onEscape, true);
    return () => document.removeEventListener('keydown', onEscape, true);
  }, [item, onClose]);

  if (!item) return null;

  const meta = item.catalogo_master || {};
  const rarita = Math.max(1, Math.min(4, Number(meta.rarita || 1)));
  const countryName = meta.paese || 'Passaporto';
  const isoCode = meta.codice_iso || '—';
  const continentName = translateContinent(meta.continente);
  const captureDate = formatExactDate(item.created_at, language);
  const ownerLabel = ownerUsername || 'Giocatore';

  return (
    <div
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
      className="fixed inset-0 z-50 bg-surface-container-lowest/92 backdrop-blur-xs flex items-center justify-center p-gutter-md sm:p-gutter-xl"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="lightbox-country-title"
        className="relative w-full max-w-[520px] max-h-[94dvh] flex flex-col items-center gap-gutter-md"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={t('closePreview')}
          className="self-end inline-flex items-center justify-center w-11 h-11 sm:w-10 sm:h-10 rounded-sm bg-surface-container-low border border-outline-variant text-on-surface hover:border-outline hover:bg-surface-container transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>

        <div className="w-full max-w-[360px] aspect-[88/125] max-h-[62dvh] bg-surface-container-lowest border border-outline-variant rounded overflow-hidden flex items-center justify-center shadow-2xl">
          {item.foto_url && !imgBroken ? (
            <img
              src={item.foto_url}
              alt={countryName}
              referrerPolicy="no-referrer"
              onError={() => setImgBroken(true)}
              className="w-full h-full object-contain bg-surface-container-lowest"
            />
          ) : (
            <div className="p-gutter-xl flex flex-col items-center justify-center text-center gap-gutter-sm">
              <BookOpen className="w-10 h-10 text-outline" aria-hidden="true" />
              <span className="font-mono text-mono-sm text-outline">{isoCode}</span>
            </div>
          )}
        </div>

        <div className="w-full bg-surface-container-low border border-outline-variant rounded p-gutter-md flex flex-col gap-gutter-sm">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <div className="flex items-baseline gap-gutter-sm min-w-0">
              <h2 id="lightbox-country-title" className="font-headline text-headline-md text-on-surface truncate">
                {countryName}
              </h2>
              <span className="font-mono text-mono-sm text-outline uppercase shrink-0">{isoCode}</span>
            </div>
            <div className="flex items-center gap-gutter-xs shrink-0" aria-label={`${t('rarity')} ${rarita}/4`}>
              {[1, 2, 3, 4].map((star) => (
                <Star
                  key={star}
                  className={`w-4 h-4 ${star <= rarita ? 'text-primary fill-primary' : 'text-outline-variant'}`}
                  aria-hidden="true"
                />
              ))}
            </div>
          </div>

          <div className="pt-gutter-xs border-t border-outline-variant flex flex-wrap items-center gap-x-gutter-sm gap-y-1 font-mono text-mono-sm text-on-surface-variant tabular-nums">
            <span>{continentName}</span>
            <span aria-hidden="true" className="text-outline">·</span>
            <span>{t('ownerLabel')} <strong className="text-on-surface font-medium">{ownerLabel}</strong></span>
            <span aria-hidden="true" className="text-outline">·</span>
            <span>{captureDate}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

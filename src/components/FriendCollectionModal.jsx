import { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { useLanguage } from '../lib/i18n';
import PassportGrid from './PassportGrid';
import LightboxModal from './LightboxModal';

export default function FriendCollectionModal({
  player,
  allCollections,
  catalog,
  profilesMap,
  myOwnedPassportIds,
  currentUserId,
  onClose,
}) {
  const { t } = useLanguage();
  const [showMissingOnly, setShowMissingOnly] = useState(false);
  const [lightboxItem, setLightboxItem] = useState(null);
  const isSelf = player.id === currentUserId;

  useEffect(() => {
    const onEscape = (e) => {
      if (e.key === 'Escape' && !lightboxItem) {
        onClose();
      }
    };
    document.addEventListener('keydown', onEscape);
    return () => document.removeEventListener('keydown', onEscape);
  }, [onClose, lightboxItem]);

  const playerItems = useMemo(
    () => allCollections.filter((item) => item.user_id === player.id),
    [allCollections, player.id]
  );

  return (
    <>
      <div
        onMouseDown={(e) => e.target === e.currentTarget && !lightboxItem && onClose()}
        className="fixed inset-0 z-30 theme-modal-backdrop flex items-center justify-center p-gutter-sm sm:p-gutter-lg"
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="friend-modal-title"
          className="w-full max-w-[1060px] max-h-[92dvh] bg-surface theme-modal-surface border border-outline-variant rounded flex flex-col overflow-hidden"
        >
          <header className="px-gutter-md sm:px-gutter-lg py-gutter-md bg-surface-container-low border-b border-outline-variant flex items-center justify-between gap-gutter-md shrink-0">
            <div className="flex flex-col gap-gutter-xs min-w-0">
              <span className="font-mono text-mono-sm text-outline uppercase">
                {isSelf ? t('yourCollectionTag') : t('playerCollectionTag')}
              </span>
              <div className="flex flex-wrap items-baseline gap-gutter-md">
                <h2 id="friend-modal-title" className="font-headline text-headline-md text-on-surface truncate">
                  {player.username}
                </h2>
                <span className="font-mono text-mono-sm text-primary tabular-nums">
                  {player.score} pt · {player.count} {player.count === 1 ? t('passportSingular') : t('passportPlural')}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label={t('close')}
              className="inline-flex items-center justify-center w-11 h-11 sm:w-9 sm:h-9 rounded-sm text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary shrink-0"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </header>

          <div className="p-gutter-md sm:p-gutter-lg overflow-y-auto flex-1">
            <PassportGrid
              items={playerItems}
              catalog={catalog}
              canDelete={false}
              onInspectItem={setLightboxItem}
              profilesMap={profilesMap}
              fallbackOwnerName={player.username}
              myOwnedPassportIds={isSelf ? undefined : myOwnedPassportIds}
              showMissingOnly={showMissingOnly}
              onToggleMissingOnly={isSelf ? undefined : setShowMissingOnly}
              emptyTitle={`${player.username} ${t('friendEmptyTitle')}`}
              emptySubtitle={t('friendEmptySubtitle')}
            />
          </div>
        </div>
      </div>

      <LightboxModal
        item={lightboxItem}
        ownerUsername={player.username}
        onClose={() => setLightboxItem(null)}
      />
    </>
  );
}

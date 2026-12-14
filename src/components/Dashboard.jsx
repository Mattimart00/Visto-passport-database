import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, LogOut, Plus, Settings } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { extractStoragePath } from '../lib/scoring';
import { LanguageToggle, useLanguage } from '../lib/i18n';
import PassportGrid from './PassportGrid';
import Leaderboard from './Leaderboard';
import UploadModal from './UploadModal';
import AccountSettingsModal from './AccountSettingsModal';
import ReplacePhotoModal from './ReplacePhotoModal';
import { HeaderPWAInstallButton } from './PWAInstallButton';
import AchievementsBar from './AchievementsBar';
import LightboxModal from './LightboxModal';
import { ThemeToggle } from '../context/ThemeContext';

const GlobeView = lazy(() => import('./GlobeView'));

export default function Dashboard({ session }) {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState('collection');
  const [catalog, setCatalog] = useState([]);
  const [allCollections, setAllCollections] = useState([]);
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [replaceState, setReplaceState] = useState(null);
  const [lightboxItem, setLightboxItem] = useState(null);
  const replacePickerRef = useRef(null);
  const pendingReplaceItemRef = useRef(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setFetchError('');
    try {
      const [catalogRes, collectionsRes, profilesRes] = await Promise.all([
        supabase.from('catalogo_master').select('*').order('paese', { ascending: true }),
        supabase
          .from('collezioni')
          .select('id, user_id, passport_id, foto_url, nota, created_at, catalogo_master(*)')
          .order('created_at', { ascending: false }),
        supabase.from('profili').select('id, username').order('username', { ascending: true }),
      ]);
      if (!catalogRes.error) setCatalog(catalogRes.data || []);
      if (!collectionsRes.error) setAllCollections(collectionsRes.data || []);
      if (!profilesRes.error) setProfiles(profilesRes.data || []);
      const err = catalogRes.error || collectionsRes.error || profilesRes.error;
      if (err) setFetchError(`Errore database: ${err.message}`);
    } catch {
      setFetchError(t('errLoadData'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const profilesMap = useMemo(() => new Map(profiles.map((p) => [p.id, p.username])), [profiles]);
  const hasProfile = profilesMap.has(session.user.id);
  const currentUsername = profilesMap.get(session.user.id) || session.user.email?.split('@')[0] || 'Giocatore';
  const myCollection = useMemo(
    () => allCollections.filter((item) => item.user_id === session.user.id),
    [allCollections, session.user.id]
  );

  const ownershipBadges = useMemo(() => {
    const ownersByPassport = new Map();
    allCollections.forEach((entry) => {
      if (entry.user_id === session.user.id || !entry.passport_id) return;
      const list = ownersByPassport.get(entry.passport_id) || new Set();
      list.add(profilesMap.get(entry.user_id) || 'Giocatore');
      ownersByPassport.set(entry.passport_id, list);
    });

    const badges = new Map();
    myCollection.forEach((item) => {
      const others = Array.from(ownersByPassport.get(item.passport_id) || []);
      if (others.length === 0) {
        badges.set(item.passport_id, t('uniqueOwner'));
      } else if (others.length <= 3) {
        badges.set(item.passport_id, `${t('alsoOwnedBy')} ${others.join(', ')}`);
      } else {
        badges.set(item.passport_id, `${t('alsoOwnedBy')} ${others.slice(0, 2).join(', ')} ${t('andOthers')} ${others.length - 2}`);
      }
    });
    return badges;
  }, [allCollections, myCollection, profilesMap, session.user.id, t]);

  const openModal = () => {
    if (catalog.length === 0 && !loading) fetchData();
    setIsModalOpen(true);
  };

  function handleUsernameUpdated(newUsername) {
    setProfiles((prev) => {
      const exists = prev.some((p) => p.id === session.user.id);
      return exists
        ? prev.map((p) => (p.id === session.user.id ? { ...p, username: newUsername } : p))
        : [...prev, { id: session.user.id, username: newUsername }];
    });
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const { error } = await supabase.from('collezioni').delete().eq('id', deleteTarget.id).eq('user_id', session.user.id);
      if (error) throw error;
      const storagePath = extractStoragePath(deleteTarget.foto_url);
      if (storagePath) await supabase.storage.from('copertine').remove([storagePath]);
      setAllCollections((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      setFetchError(err?.message ? `${t('errDeletePassport')} (${err.message})` : t('errDeletePassport'));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  function handleReplaceRequest(item) {
    pendingReplaceItemRef.current = item;
    if (replacePickerRef.current) {
      replacePickerRef.current.value = '';
      replacePickerRef.current.click();
    } else {
      setReplaceState({ item, file: null });
    }
  }

  function handleReplaceFilePicked(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    const item = pendingReplaceItemRef.current;
    pendingReplaceItemRef.current = null;
    if (!file || !item) return;
    if (!file.type.startsWith('image/')) {
      setFetchError(t('errInvalidImage'));
      return;
    }
    setReplaceState({ item, file });
  }

  function handlePhotoReplaced(collectionId, newFotoUrl) {
    setAllCollections((prev) =>
      prev.map((entry) => (entry.id === collectionId ? { ...entry, foto_url: newFotoUrl } : entry))
    );
  }

  return (
    <div className="min-h-screen w-full app-canvas flex flex-col overflow-x-hidden">
      <header className="w-full bg-surface-container-low theme-glass-panel border-b border-outline-variant">
        <div className="max-w-[1200px] mx-auto px-gutter-md sm:px-gutter-lg py-gutter-sm sm:py-gutter-md flex flex-col lg:flex-row lg:items-center lg:justify-between gap-gutter-sm lg:gap-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <div className="flex items-baseline gap-gutter-sm shrink-0">
              <h1 className="font-headline text-headline-md text-on-surface">Visto</h1>
              <span className="hidden sm:inline font-mono text-mono-sm text-outline uppercase">{t('brandSubtitle')}</span>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-gutter-xs sm:gap-gutter-sm lg:hidden">
              <HeaderPWAInstallButton />
              <ThemeToggle />
              <LanguageToggle />
              <button type="button" onClick={() => setIsAccountOpen(true)} aria-label={t('accountSettings')} className="inline-flex items-center gap-gutter-xs px-gutter-sm min-h-[44px] sm:min-h-[40px] rounded-sm bg-surface-container-lowest border border-outline-variant text-on-surface hover:border-outline transition-colors">
                <span className="font-mono text-mono-sm max-w-[96px] truncate">{currentUsername}</span>
                <Settings className="w-4 h-4 text-outline shrink-0" aria-hidden="true" />
              </button>
              <button type="button" onClick={() => supabase.auth.signOut()} aria-label={t('logout')} className="inline-flex items-center justify-center gap-gutter-xs px-gutter-sm sm:px-gutter-md min-h-[44px] sm:min-h-[40px] rounded-sm bg-surface-container-lowest text-on-surface border border-outline-variant font-label text-label-lg hover:border-outline">
                <LogOut className="w-[18px] h-[18px]" aria-hidden="true" />
                <span className="hidden sm:inline">{t('logout')}</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between lg:justify-end gap-gutter-sm sm:gap-gutter-md flex-1">
            <nav aria-label="Main navigation" className="w-full sm:w-auto flex items-center gap-1 p-1 rounded-sm bg-surface-container-lowest border border-outline-variant overflow-x-auto">
              <button type="button" onClick={() => setActiveTab('collection')} className={`flex-1 sm:flex-none min-h-[40px] sm:min-h-[34px] px-gutter-md py-1.5 rounded-sm font-label text-label-sm transition-colors duration-state-change ease-state-change whitespace-nowrap ${activeTab === 'collection' ? 'bg-surface-container-high text-primary' : 'text-on-surface-variant hover:text-on-surface'}`}>
                {t('tabCollection')}
              </button>
              <button type="button" onClick={() => setActiveTab('leaderboard')} className={`flex-1 sm:flex-none min-h-[40px] sm:min-h-[34px] px-gutter-md py-1.5 rounded-sm font-label text-label-sm transition-colors duration-state-change ease-state-change whitespace-nowrap ${activeTab === 'leaderboard' ? 'bg-surface-container-high text-primary' : 'text-on-surface-variant hover:text-on-surface'}`}>
                {t('tabLeaderboard')}
              </button>
              <button type="button" onClick={() => setActiveTab('globe')} className={`flex-1 sm:flex-none min-h-[40px] sm:min-h-[34px] px-gutter-md py-1.5 rounded-sm font-label text-label-sm transition-colors duration-state-change ease-state-change whitespace-nowrap ${activeTab === 'globe' ? 'bg-surface-container-high text-primary' : 'text-on-surface-variant hover:text-on-surface'}`}>
                {t('tabGlobe')}
              </button>
            </nav>

            <div className="hidden lg:flex items-center gap-gutter-sm">
              <HeaderPWAInstallButton />
              <ThemeToggle />
              <LanguageToggle />
              <button type="button" onClick={() => setIsAccountOpen(true)} aria-label={t('accountSettings')} className="inline-flex items-center gap-gutter-xs px-gutter-sm py-1.5 min-h-[40px] rounded-sm bg-surface-container-lowest border border-outline-variant text-on-surface hover:border-outline hover:bg-surface-container transition-colors">
                <span className="font-mono text-mono-sm max-w-[140px] truncate">{currentUsername}</span>
                <Settings className="w-4 h-4 text-outline shrink-0" aria-hidden="true" />
              </button>
            </div>

            <button type="button" onClick={openModal} className="hidden sm:inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm min-h-[40px] rounded-sm bg-primary text-on-primary border border-primary font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-primary-container hover:text-on-primary-container hover:border-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary whitespace-nowrap shrink-0">
              <span>{t('addPassport')}</span>
            </button>

            <button type="button" onClick={() => supabase.auth.signOut()} className="hidden lg:inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm min-h-[40px] rounded-sm bg-surface-container-lowest text-on-surface border border-outline-variant font-label text-label-lg transition-colors duration-state-change ease-state-change hover:border-outline hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary whitespace-nowrap shrink-0">
              <LogOut className="w-[18px] h-[18px]" aria-hidden="true" />
              <span>{t('logout')}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1200px] mx-auto px-gutter-md sm:px-gutter-lg pt-gutter-md sm:pt-gutter-lg pb-24 sm:pb-gutter-lg flex flex-col gap-gutter-lg">
        {fetchError && (
          <div role="alert" className="w-full bg-surface-container-low border border-error rounded p-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
            <p className="font-body text-body-sm text-error">{fetchError}</p>
            <button type="button" onClick={fetchData} className="px-gutter-md py-gutter-xs min-h-[40px] rounded-sm bg-surface-container text-on-surface border border-outline-variant font-label text-label-sm hover:border-outline">{t('retry')}</button>
          </div>
        )}

        {activeTab === 'collection' ? (
          <>
            {!loading && <AchievementsBar userId={session.user.id} allCollections={allCollections} />}
            <PassportGrid
              items={myCollection}
              catalog={catalog}
              loading={loading}
              canDelete
              onDeleteRequest={setDeleteTarget}
              onReplaceRequest={handleReplaceRequest}
              onInspectItem={setLightboxItem}
              profilesMap={profilesMap}
              fallbackOwnerName={currentUsername}
              ownershipBadges={ownershipBadges}
              emptyActionLabel={t('addPassport')}
              onEmptyAction={openModal}
            />
          </>
        ) : activeTab === 'leaderboard' ? (
          <Leaderboard profiles={profiles} allCollections={allCollections} catalog={catalog} currentUserId={session.user.id} loading={loading} />
        ) : (
          <Suspense
            fallback={
              <div className="w-full h-[64dvh] min-h-[440px] max-h-[680px] globe-canvas-bg border border-outline-variant rounded flex flex-col items-center justify-center gap-gutter-sm">
                <Loader2 className="w-7 h-7 text-primary animate-spin" aria-hidden="true" />
                <p className="font-mono text-mono-sm text-on-surface-variant">{t('globeLoading')}</p>
              </div>
            }
          >
            <GlobeView
              allCollections={allCollections}
              catalog={catalog}
              profiles={profiles}
              currentUserId={session.user.id}
            />
          </Suspense>
        )}
      </main>

      <div className="sm:hidden fixed bottom-0 left-0 right-0 z-10 p-gutter-md bg-gradient-to-t from-surface via-surface/95 to-transparent pointer-events-none">
        <button type="button" onClick={openModal} className="pointer-events-auto w-full min-h-[48px] inline-flex items-center justify-center gap-gutter-xs px-gutter-lg rounded-sm bg-primary text-on-primary border border-primary font-label text-label-lg shadow-lg active:opacity-90">
          <Plus className="w-5 h-5" aria-hidden="true" />
          <span>{t('addPassport').replace(/^\+\s*/, '')}</span>
        </button>
      </div>

      <input
        ref={replacePickerRef}
        type="file"
        accept="image/*"
        onChange={handleReplaceFilePicked}
        className="sr-only"
      />

      <UploadModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} catalog={catalog} catalogLoading={loading} session={session} onSuccess={fetchData} />

      <ReplacePhotoModal
        item={replaceState?.item || null}
        initialFile={replaceState?.file || null}
        session={session}
        onClose={() => setReplaceState(null)}
        onSuccess={handlePhotoReplaced}
      />

      <AccountSettingsModal isOpen={isAccountOpen} onClose={() => setIsAccountOpen(false)} session={session} currentUsername={currentUsername} hasProfile={hasProfile} myCollection={myCollection} onUsernameUpdated={handleUsernameUpdated} />

      <LightboxModal
        item={lightboxItem}
        ownerUsername={currentUsername}
        onClose={() => setLightboxItem(null)}
      />

      {deleteTarget && (
        <div className="fixed inset-0 z-40 theme-modal-backdrop flex items-center justify-center p-gutter-md">
          <div role="dialog" aria-modal="true" aria-labelledby="delete-title" className="w-full max-w-[400px] bg-surface-container-low theme-modal-surface border border-outline-variant rounded p-gutter-lg flex flex-col gap-gutter-md">
            <h2 id="delete-title" className="font-headline text-headline-md text-on-surface">{t('deleteConfirmTitle')}</h2>
            <p className="font-body text-body-sm text-on-surface-variant">
              <strong className="text-on-surface">{deleteTarget.catalogo_master?.paese || ''}</strong> {t('deleteConfirmBody')}
            </p>
            <div className="flex items-center justify-end gap-gutter-sm pt-gutter-sm border-t border-outline-variant">
              <button type="button" disabled={deleting} onClick={() => setDeleteTarget(null)} className="px-gutter-lg py-gutter-sm min-h-11 rounded-sm bg-surface-container-lowest text-on-surface border border-outline-variant font-label text-label-lg hover:border-outline">{t('cancel')}</button>
              <button type="button" disabled={deleting} onClick={confirmDelete} className="px-gutter-lg py-gutter-sm min-h-11 rounded-sm bg-error-container text-on-error-container border border-error font-label text-label-lg hover:opacity-90 disabled:opacity-60">
                {deleting ? t('deleting') : t('delete')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

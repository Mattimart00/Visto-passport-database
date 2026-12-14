import { useEffect, useState } from 'react';
import { AlertTriangle, Check, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { extractStoragePath } from '../lib/scoring';
import { useLanguage } from '../lib/i18n';
import { AccountPWASection } from './PWAInstallButton';

export default function AccountSettingsModal({
  isOpen,
  onClose,
  session,
  currentUsername,
  hasProfile,
  myCollection,
  onUsernameUpdated,
}) {
  const { t } = useLanguage();
  const [usernameInput, setUsernameInput] = useState(currentUsername);
  const [savingUsername, setSavingUsername] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState({ type: '', text: '' });
  const [confirmStep, setConfirmStep] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setUsernameInput(currentUsername);
      setProfileFeedback({ type: '', text: '' });
      setConfirmStep(false);
      setDeleteError('');
      setDeletingAccount(false);
    }
  }, [isOpen, currentUsername]);

  useEffect(() => {
    if (!isOpen) return;
    const onEscape = (e) => e.key === 'Escape' && !deletingAccount && onClose();
    document.addEventListener('keydown', onEscape);
    return () => document.removeEventListener('keydown', onEscape);
  }, [isOpen, deletingAccount, onClose]);

  if (!isOpen) return null;

  async function handleSaveUsername(e) {
    e.preventDefault();
    const cleaned = usernameInput.trim();
    if (cleaned.length < 2) {
      setProfileFeedback({ type: 'error', text: t('errShortUsername') });
      return;
    }

    setSavingUsername(true);
    setProfileFeedback({ type: '', text: '' });
    try {
      const { error } = hasProfile
        ? await supabase.from('profili').update({ username: cleaned }).eq('id', session.user.id)
        : await supabase.from('profili').upsert({ id: session.user.id, username: cleaned });

      if (error) {
        setProfileFeedback({
          type: 'error',
          text: error.code === '23505' ? t('errUsernameTaken') : error.message,
        });
        return;
      }
      onUsernameUpdated(cleaned);
      setProfileFeedback({ type: 'success', text: t('usernameSaved') });
    } catch {
      setProfileFeedback({ type: 'error', text: t('errConnection') });
    } finally {
      setSavingUsername(false);
    }
  }

  async function handleDeleteAccount() {
    setDeletingAccount(true);
    setDeleteError('');
    try {
      const paths = new Set();
      myCollection.forEach((item) => {
        const p = extractStoragePath(item.foto_url);
        if (p) paths.add(p);
      });

      const { data: listedFiles } = await supabase.storage.from('copertine').list(session.user.id);
      if (Array.isArray(listedFiles)) {
        listedFiles.forEach((f) => f?.name && paths.add(`${session.user.id}/${f.name}`));
      }

      if (paths.size > 0) {
        await supabase.storage.from('copertine').remove(Array.from(paths));
      }

      const { error: rpcError } = await supabase.rpc('delete_own_account');
      if (rpcError) {
        const msg = (rpcError.message || '').toLowerCase();
        setDeleteError(
          msg.includes('delete_own_account') || msg.includes('function')
            ? t('errDeleteAccountMissingRpc')
            : rpcError.message
        );
        return;
      }

      await supabase.auth.signOut();
      onClose();
    } catch (err) {
      setDeleteError(err?.message || t('errConnection'));
    } finally {
      setDeletingAccount(false);
    }
  }

  return (
    <div
      onMouseDown={(e) => e.target === e.currentTarget && !deletingAccount && onClose()}
      className="fixed inset-0 z-40 theme-modal-backdrop flex items-center justify-center p-gutter-sm sm:p-gutter-lg"
    >
      <div role="dialog" aria-modal="true" aria-labelledby="account-modal-title" className="w-full max-w-[480px] max-h-[92dvh] bg-surface-container-low theme-modal-surface border border-outline-variant rounded flex flex-col overflow-hidden">
        <header className="px-gutter-md sm:px-gutter-lg py-gutter-md border-b border-outline-variant flex items-center justify-between gap-gutter-md shrink-0">
          <div className="flex flex-col gap-gutter-xs min-w-0">
            <span className="font-mono text-mono-sm text-outline uppercase truncate">{session.user.email}</span>
            <h2 id="account-modal-title" className="font-headline text-headline-md text-on-surface">{t('accountSettings')}</h2>
          </div>
          <button type="button" onClick={onClose} disabled={deletingAccount} aria-label={t('close')} className="inline-flex items-center justify-center w-11 h-11 sm:w-9 sm:h-9 rounded-sm text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors shrink-0">
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </header>

        <div className="p-gutter-md sm:p-gutter-lg overflow-y-auto flex-1 flex flex-col gap-gutter-lg">
          <form onSubmit={handleSaveUsername} className="flex flex-col gap-gutter-sm">
            <span className="font-mono text-mono-sm text-outline uppercase">{t('profileSection')}</span>
            <label htmlFor="settings-username-input" className="font-label text-label-sm text-on-surface-variant">{t('usernameLabel')}</label>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-gutter-sm">
              <input
                id="settings-username-input"
                type="text"
                maxLength={24}
                value={usernameInput}
                onChange={(e) => setUsernameInput(e.target.value)}
                className="flex-1 min-h-11 sm:min-h-10 px-gutter-md py-gutter-xs rounded-sm bg-surface-container-lowest border border-outline-variant text-on-surface font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
              />
              <button type="submit" disabled={savingUsername || deletingAccount} className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md min-h-11 sm:min-h-10 rounded-sm bg-primary text-on-primary font-label text-label-lg hover:bg-primary-container hover:text-on-primary-container disabled:opacity-60 whitespace-nowrap">
                <Check className="w-4 h-4" aria-hidden="true" />
                <span>{t('saveUsername')}</span>
              </button>
            </div>
            {profileFeedback.text && (
              <p role="alert" className={`font-body text-body-sm ${profileFeedback.type === 'error' ? 'text-error' : 'text-primary'}`}>
                {profileFeedback.text}
              </p>
            )}
          </form>

          <AccountPWASection />

          <section className="pt-gutter-lg border-t border-outline-variant flex flex-col gap-gutter-sm">
            <span className="font-mono text-mono-sm text-error uppercase">{t('dangerZone')}</span>
            <div className="p-gutter-md rounded-sm bg-surface-container-lowest border border-error/40 flex flex-col gap-gutter-sm">
              <div className="flex items-start gap-gutter-sm">
                <AlertTriangle className="w-5 h-5 text-error shrink-0 mt-0.5" aria-hidden="true" />
                <div className="flex flex-col gap-gutter-xs">
                  <h3 className="font-title text-title-md text-on-surface">{t('deleteAccountTitle')}</h3>
                  <p className="font-body text-body-sm text-on-surface-variant">{t('deleteAccountDesc')}</p>
                </div>
              </div>

              {deleteError && <p role="alert" className="font-body text-body-sm text-error">{deleteError}</p>}

              {!confirmStep ? (
                <div className="flex justify-end pt-gutter-xs">
                  <button type="button" onClick={() => setConfirmStep(true)} className="w-full sm:w-auto px-gutter-md py-gutter-xs min-h-11 sm:min-h-10 rounded-sm bg-error-container text-on-error-container border border-error font-label text-label-sm hover:opacity-90">
                    {t('deleteAccountTitle')}
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-gutter-sm pt-gutter-xs border-t border-outline-variant">
                  <p className="font-body text-body-sm text-error">{t('deleteAccountConfirmPrompt')}</p>
                  <div className="flex flex-wrap items-center justify-end gap-gutter-sm">
                    <button type="button" disabled={deletingAccount} onClick={() => setConfirmStep(false)} className="flex-1 sm:flex-none px-gutter-md py-gutter-xs min-h-11 sm:min-h-9 rounded-sm bg-surface-container text-on-surface border border-outline-variant font-label text-label-sm hover:border-outline">
                      {t('cancel')}
                    </button>
                    <button type="button" disabled={deletingAccount} onClick={handleDeleteAccount} className="flex-1 sm:flex-none px-gutter-md py-gutter-xs min-h-11 sm:min-h-9 rounded-sm bg-error-container text-on-error-container border border-error font-label text-label-sm hover:opacity-90 disabled:opacity-60">
                      {deletingAccount ? t('deletingAccount') : t('confirmDeleteAccount')}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

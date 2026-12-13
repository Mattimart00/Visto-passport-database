import { useEffect, useState } from 'react';
import { Download, Share, Smartphone } from 'lucide-react';
import { useLanguage } from '../lib/i18n';

function isStandaloneMode() {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
  );
}

function isIOSDevice() {
  if (typeof navigator === 'undefined') return false;
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isInstalled, setIsInstalled] = useState(isStandaloneMode);
  const [isIOS] = useState(isIOSDevice);

  useEffect(() => {
    const onBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    const onInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  async function triggerInstall() {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setDeferredPrompt(null);
      return true;
    }
    return false;
  }

  return {
    isInstalled,
    canPromptInstall: Boolean(deferredPrompt),
    isIOS,
    triggerInstall,
  };
}

export function HeaderPWAInstallButton() {
  const { t } = useLanguage();
  const { isInstalled, canPromptInstall, triggerInstall } = usePWAInstall();

  if (isInstalled || !canPromptInstall) return null;

  return (
    <button
      type="button"
      onClick={triggerInstall}
      aria-label={t('installApp')}
      className="inline-flex items-center gap-gutter-xs px-gutter-sm min-h-[44px] sm:min-h-[40px] rounded-sm bg-surface-container-lowest border border-primary/50 text-primary font-label text-label-sm hover:border-primary hover:bg-surface-container transition-colors whitespace-nowrap shrink-0"
    >
      <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
      <span className="hidden sm:inline">{t('installApp')}</span>
    </button>
  );
}

export function AccountPWASection() {
  const { t } = useLanguage();
  const { isInstalled, canPromptInstall, isIOS, triggerInstall } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;
  if (!canPromptInstall && !isIOS) return null;

  return (
    <section className="pt-gutter-lg border-t border-outline-variant flex flex-col gap-gutter-sm">
      <span className="font-mono text-mono-sm text-outline uppercase">{t('pwaSection')}</span>
      <div className="p-gutter-md rounded-sm bg-surface-container-lowest border border-outline-variant flex flex-col gap-gutter-sm">
        <div className="flex items-start gap-gutter-sm">
          <Smartphone className="w-5 h-5 text-primary shrink-0 mt-0.5" aria-hidden="true" />
          <div className="flex flex-col gap-gutter-xs">
            <h3 className="font-title text-title-md text-on-surface">{t('installApp')}</h3>
            <p className="font-body text-body-sm text-on-surface-variant">{t('installAppDesc')}</p>
          </div>
        </div>

        {canPromptInstall ? (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={triggerInstall}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-gutter-xs px-gutter-md min-h-11 sm:min-h-10 rounded-sm bg-primary text-on-primary font-label text-label-sm hover:bg-primary-container hover:text-on-primary-container"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>{t('installApp')}</span>
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-gutter-sm">
            {!showIOSGuide ? (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(true)}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-gutter-xs px-gutter-md min-h-11 sm:min-h-10 rounded-sm bg-surface-container border border-outline-variant text-on-surface font-label text-label-sm hover:border-outline"
                >
                  <Share className="w-4 h-4 text-primary" aria-hidden="true" />
                  <span>{t('iosInstallTitle')}</span>
                </button>
              </div>
            ) : (
              <div className="p-gutter-sm rounded-sm bg-surface-container border border-outline-variant flex flex-col gap-1">
                <p className="font-body text-body-sm text-on-surface">{t('iosInstallStep1')}</p>
                <p className="font-body text-body-sm text-on-surface">{t('iosInstallStep2')}</p>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

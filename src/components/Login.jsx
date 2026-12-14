import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { LanguageToggle, useLanguage } from '../lib/i18n';
import { ThemeToggle } from '../context/ThemeContext';

export default function Login() {
  const { t } = useLanguage();
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const isRegister = mode === 'register';

  function mapAuthError(message) {
    const msg = (message || '').toLowerCase();
    if (msg.includes('invalid login credentials')) return t('errInvalidCredentials');
    if (msg.includes('user already registered')) return t('errUserExists');
    if (msg.includes('email not confirmed')) return t('errEmailNotConfirmed');
    if (msg.includes('password should be at least')) return t('errShortPassword');
    return message || t('errAuthGeneric');
  }

  function toggleMode() {
    setMode((prev) => (prev === 'login' ? 'register' : 'login'));
    setFeedback({ type: '', text: '' });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const trimmedEmail = email.trim();

    if (!isSupabaseConfigured) {
      setFeedback({ type: 'error', text: t('errMissingSupabase') });
      return;
    }
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setFeedback({ type: 'error', text: t('errInvalidEmail') });
      return;
    }
    if (!password || password.length < 6) {
      setFeedback({ type: 'error', text: t('errShortPassword') });
      return;
    }

    setLoading(true);
    setFeedback({ type: '', text: '' });

    try {
      if (isRegister) {
        const { data, error } = await supabase.auth.signUp({ email: trimmedEmail, password });
        if (error) {
          setFeedback({ type: 'error', text: mapAuthError(error.message) });
        } else if (data?.user && !data?.session) {
          setFeedback({ type: 'info', text: t('registerConfirmEmail') });
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: trimmedEmail, password });
        if (error) setFeedback({ type: 'error', text: mapAuthError(error.message) });
      }
    } catch {
      setFeedback({ type: 'error', text: t('errConnection') });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen w-full app-canvas flex items-center justify-center p-gutter-md sm:p-gutter-lg">
      <main className="w-full max-w-[420px]">
        <article className="w-full bg-surface-container-low theme-glass-panel border border-outline-variant rounded p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-lg">
          <header className="flex flex-col gap-gutter-xs border-b border-outline-variant pb-gutter-lg">
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <span className="font-mono text-mono-sm text-outline tracking-wider uppercase">
                Visto · {t('brandSubtitle')}
              </span>
              <div className="flex items-center gap-1.5">
                <ThemeToggle />
                <LanguageToggle />
              </div>
            </div>
            <h1 className="font-headline text-headline-lg text-on-surface text-balance">
              {isRegister ? t('registerTitle') : t('loginTitle')}
            </h1>
            <p className="font-body text-body-sm text-on-surface-variant text-pretty">
              {isRegister ? t('registerSubtitle') : t('loginSubtitle')}
            </p>
          </header>

          <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md" noValidate>
            <label className="w-full flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-on-surface-variant">{t('emailLabel')}</span>
              <input
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder={t('emailPlaceholder')}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full min-h-[44px] px-gutter-md py-gutter-sm rounded-sm bg-surface-container-lowest border border-outline-variant text-on-surface placeholder:text-outline font-body text-body-md transition-colors duration-state-change ease-state-change hover:border-outline focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
              />
            </label>

            <label className="w-full flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-on-surface-variant">{t('passwordLabel')}</span>
              <div className="relative flex items-center">
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={isRegister ? 'new-password' : 'current-password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full min-h-[44px] pl-gutter-md pr-10 py-gutter-sm rounded-sm bg-surface-container-lowest border border-outline-variant text-on-surface placeholder:text-outline font-body text-body-md transition-colors duration-state-change ease-state-change hover:border-outline focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? t('hidePassword') : t('showPassword')}
                  aria-pressed={showPassword}
                  className="absolute right-1.5 inline-flex items-center justify-center w-8 h-8 rounded-sm text-on-surface-variant hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-state-change ease-state-change"
                >
                  {showPassword ? <EyeOff className="w-[18px] h-[18px]" aria-hidden="true" /> : <Eye className="w-[18px] h-[18px]" aria-hidden="true" />}
                </button>
              </div>
            </label>

            {feedback.text && (
              <p role="alert" className={`font-body text-body-sm ${feedback.type === 'error' ? 'text-error' : 'text-primary'}`}>
                {feedback.text}
              </p>
            )}

            <div className="flex flex-col gap-gutter-sm pt-gutter-sm">
              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm min-h-[44px] rounded-sm bg-primary text-on-primary border border-primary font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-primary-container hover:text-on-primary-container hover:border-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface-container-low active:opacity-90 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <span>
                  {loading
                    ? isRegister ? t('registering') : t('loggingIn')
                    : isRegister ? t('registerTitle') : t('loginTitle')}
                </span>
              </button>

              <button
                type="button"
                onClick={toggleMode}
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm min-h-[44px] rounded-sm bg-surface-container-lowest text-on-surface border border-outline-variant font-label text-label-lg transition-colors duration-state-change ease-state-change hover:border-outline hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface-container-low active:bg-surface-container-high disabled:opacity-60"
              >
                <span>{isRegister ? t('loginTitle') : t('registerTitle')}</span>
              </button>
            </div>
          </form>
        </article>
      </main>
    </div>
  );
}

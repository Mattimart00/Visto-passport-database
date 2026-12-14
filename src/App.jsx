import { useEffect, useState } from 'react';
import { supabase } from './lib/supabase';
import { LanguageProvider, useLanguage } from './lib/i18n';
import { ThemeProvider } from './context/ThemeContext';
import Login from './components/Login';
import Dashboard from './components/Dashboard';

function AppContent() {
  const { t } = useLanguage();
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (mounted) {
        setSession(data?.session ?? null);
        setAuthLoading(false);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession ?? null);
      setAuthLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  if (authLoading) {
    return (
      <div className="min-h-screen w-full app-canvas flex items-center justify-center p-gutter-lg">
        <p className="font-mono text-mono-sm text-outline uppercase">
          {t('loadingSession')}
        </p>
      </div>
    );
  }

  return session ? <Dashboard session={session} /> : <Login />;
}

export default function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <AppContent />
      </LanguageProvider>
    </ThemeProvider>
  );
}

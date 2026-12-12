import { createContext, useCallback, useContext, useEffect, useState } from 'react';

const STORAGE_KEY = 'visto_language';

const CONTINENT_EN = {
  Europa: 'Europe',
  Asia: 'Asia',
  Africa: 'Africa',
  'Nord America': 'North America',
  'Sud America': 'South America',
  Americhe: 'Americas',
  Oceania: 'Oceania',
};

const TRANSLATIONS = {
  it: {
    brandSubtitle: 'Archivio Passaporti',
    loadingSession: 'Caricamento sessione...',
    loginTitle: 'Accedi',
    registerTitle: 'Registrati',
    loginSubtitle: 'Inserisci le tue credenziali per aprire la tua collezione.',
    registerSubtitle: 'Crea un account per iniziare la tua collezione di passaporti.',
    emailLabel: 'Email',
    emailPlaceholder: 'nome@esempio.it',
    passwordLabel: 'Password',
    showPassword: 'Mostra password',
    hidePassword: 'Nascondi password',
    loggingIn: 'Accesso in corso...',
    registering: 'Registrazione in corso...',
    errMissingSupabase: 'Configurazione Supabase mancante: imposta VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY.',
    errInvalidEmail: 'Inserisci un indirizzo email valido.',
    errShortPassword: 'La password deve contenere almeno 6 caratteri.',
    errInvalidCredentials: 'Email o password non validi.',
    errUserExists: 'Esiste già un account associato a questa email.',
    errEmailNotConfirmed: 'Conferma il tuo indirizzo email prima di accedere.',
    errAuthGeneric: 'Si è verificato un errore durante l’autenticazione.',
    errConnection: 'Errore di connessione. Riprova tra poco.',
    registerConfirmEmail: 'Registrazione completata. Controlla la tua email per confermare l’account.',
    tabCollection: 'La Mia Collezione',
    tabLeaderboard: 'Classifica & Amici',
    addPassport: '+ Aggiungi Passaporto',
    logout: 'Esci',
    accountSettings: 'Impostazioni account',
    retry: 'Riprova',
    errLoadData: 'Impossibile caricare i dati. Riprova tra poco.',
    errDeletePassport: 'Impossibile eliminare il passaporto.',
    deleteConfirmTitle: 'Eliminare questo passaporto dalla collezione?',
    deleteConfirmBody: 'verrà rimosso dalla tua collezione e dal punteggio in classifica.',
    cancel: 'Annulla',
    delete: 'Elimina',
    deleting: 'Eliminazione...',
    searchCountry: 'Cerca paese',
    searchPlaceholder: 'Es. Italia, Giappone, Svizzera...',
    continent: 'Continente',
    allContinents: 'Tutti i continenti',
    rarity: 'Rarità',
    allRarities: 'Tutte (1–4 ★)',
    star1: '1 stella',
    star2: '2 stelle',
    star3: '3 stelle',
    star4: '4 stelle',
    sort: 'Ordina',
    sortAlpha: 'A–Z',
    sortRarity: 'Rarità',
    missingOnly: 'Mostra solo quelli che mi mancano',
    passportSingular: 'passaporto',
    passportPlural: 'passaporti',
    inCollection: 'nella collezione',
    formatLabel: 'FORMATO 88:125',
    missingBadge: 'Ti manca',
    uniqueOwner: 'Unico in classifica',
    alsoOwnedBy: 'Posseduto anche da:',
    andOthers: 'e altri',
    emptyMyTitle: 'Nessun passaporto nella collezione',
    emptyMySubtitle: 'Aggiungi il tuo primo passaporto per iniziare la tua collezione.',
    emptySearchTitle: 'Nessun passaporto trovato',
    emptySearchSubtitle: 'Prova a modificare i filtri di ricerca o selezione.',
    resetFilters: 'Reimposta filtri',
    newPassportTag: 'Nuovo Passaporto',
    addModalTitle: 'Aggiungi alla collezione',
    close: 'Chiudi',
    countryLabel: 'Paese',
    countryPlaceholder: 'Cerca o seleziona un paese...',
    openCountryList: 'Apri lista paesi',
    loadingCountries: 'Caricamento paesi...',
    catalogBlocked: 'Catalogo vuoto o bloccato dalle policy RLS su catalogo_master.',
    noCountryFound: 'Nessun paese trovato',
    coverLabel: 'Copertina passaporto (88:125)',
    dragImage: 'Trascina qui l’immagine',
    browseImage: 'oppure clicca per scegliere un file JPG, PNG o WebP',
    saveToCollection: 'Salva nella collezione',
    saving: 'Salvataggio in corso...',
    errInvalidImage: 'Seleziona un file immagine valido (JPG, PNG o WebP).',
    errSelectCountry: 'Seleziona un paese dall’elenco prima di salvare.',
    errSelectCover: 'Carica un’immagine della copertina prima di salvare.',
    errDuplicatePassport: 'Hai già questo passaporto in collezione.',
    errSavePassport: 'Errore durante il salvataggio del passaporto. Riprova.',
    leaderboardHint: '1★ = 1 pt · 2★ = 3 pt · 3★ = 5 pt · 4★ = 10 pt. Clicca su un giocatore per esplorare la sua collezione.',
    rankPoints: 'Punti Rarità',
    rankCount: 'Totale Passaporti',
    noPlayers: 'Nessun giocatore in classifica',
    noPlayersHint: 'I profili registrati appariranno qui automaticamente.',
    youTag: '· Tu',
    yourCollectionTag: 'La tua collezione',
    playerCollectionTag: 'Collezione giocatore',
    friendEmptyTitle: 'non ha ancora passaporti',
    friendEmptySubtitle: 'Quando aggiungerà dei passaporti, compariranno qui.',
    profileSection: 'Profilo',
    usernameLabel: 'Username',
    saveUsername: 'Salva username',
    usernameSaved: 'Username aggiornato.',
    errShortUsername: 'Inserisci almeno 2 caratteri.',
    errUsernameTaken: 'Username già in uso.',
    dangerZone: 'Zona pericolosa',
    deleteAccountTitle: 'Elimina account',
    deleteAccountDesc: 'Rimuove definitivamente il tuo account, il profilo, tutti i passaporti salvati e le immagini caricate.',
    deleteAccountConfirmPrompt: 'Sei sicuro? Questa azione è irreversibile.',
    confirmDeleteAccount: 'Conferma eliminazione',
    deletingAccount: 'Eliminazione account...',
    errDeleteAccountMissingRpc: 'Funzione RPC "delete_own_account" mancante o non autorizzata su Supabase.',
  },
  en: {
    brandSubtitle: 'Passport Archive',
    loadingSession: 'Loading session...',
    loginTitle: 'Sign in',
    registerTitle: 'Sign up',
    loginSubtitle: 'Enter your credentials to open your collection.',
    registerSubtitle: 'Create an account to start your passport collection.',
    emailLabel: 'Email',
    emailPlaceholder: 'name@example.com',
    passwordLabel: 'Password',
    showPassword: 'Show password',
    hidePassword: 'Hide password',
    loggingIn: 'Signing in...',
    registering: 'Signing up...',
    errMissingSupabase: 'Missing Supabase config: set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.',
    errInvalidEmail: 'Please enter a valid email address.',
    errShortPassword: 'Password must be at least 6 characters.',
    errInvalidCredentials: 'Invalid email or password.',
    errUserExists: 'An account with this email already exists.',
    errEmailNotConfirmed: 'Please confirm your email address before signing in.',
    errAuthGeneric: 'An error occurred during authentication.',
    errConnection: 'Connection error. Please try again shortly.',
    registerConfirmEmail: 'Registration complete. Check your email to confirm your account.',
    tabCollection: 'My Collection',
    tabLeaderboard: 'Leaderboard & Friends',
    addPassport: '+ Add Passport',
    logout: 'Sign out',
    accountSettings: 'Account settings',
    retry: 'Retry',
    errLoadData: 'Unable to load data. Please try again shortly.',
    errDeletePassport: 'Unable to delete passport.',
    deleteConfirmTitle: 'Delete this passport from your collection?',
    deleteConfirmBody: 'will be removed from your collection and leaderboard score.',
    cancel: 'Cancel',
    delete: 'Delete',
    deleting: 'Deleting...',
    searchCountry: 'Search country',
    searchPlaceholder: 'e.g. Italy, Japan, Switzerland...',
    continent: 'Continent',
    allContinents: 'All continents',
    rarity: 'Rarity',
    allRarities: 'All (1–4 ★)',
    star1: '1 star',
    star2: '2 stars',
    star3: '3 stars',
    star4: '4 stars',
    sort: 'Sort',
    sortAlpha: 'A–Z',
    sortRarity: 'Rarity',
    missingOnly: 'Show only missing from mine',
    passportSingular: 'passport',
    passportPlural: 'passports',
    inCollection: 'in collection',
    formatLabel: 'FORMAT 88:125',
    missingBadge: 'Missing',
    uniqueOwner: 'Unique on leaderboard',
    alsoOwnedBy: 'Also owned by:',
    andOthers: 'and',
    emptyMyTitle: 'No passports in your collection',
    emptyMySubtitle: 'Add your first passport to start your collection.',
    emptySearchTitle: 'No passports found',
    emptySearchSubtitle: 'Try adjusting your search or filter selection.',
    resetFilters: 'Reset filters',
    newPassportTag: 'New Passport',
    addModalTitle: 'Add to collection',
    close: 'Close',
    countryLabel: 'Country',
    countryPlaceholder: 'Search or select a country...',
    openCountryList: 'Open country list',
    loadingCountries: 'Loading countries...',
    catalogBlocked: 'Catalog is empty or blocked by RLS policies on catalogo_master.',
    noCountryFound: 'No country found',
    coverLabel: 'Passport cover (88:125)',
    dragImage: 'Drag image here',
    browseImage: 'or click to choose a JPG, PNG, or WebP file',
    saveToCollection: 'Save to collection',
    saving: 'Saving...',
    errInvalidImage: 'Please select a valid image file (JPG, PNG, or WebP).',
    errSelectCountry: 'Select a country from the list before saving.',
    errSelectCover: 'Upload a cover image before saving.',
    errDuplicatePassport: 'You already have this passport in your collection.',
    errSavePassport: 'Error saving passport. Please try again.',
    leaderboardHint: '1★ = 1 pt · 2★ = 3 pt · 3★ = 5 pt · 4★ = 10 pt. Click any player to inspect their collection.',
    rankPoints: 'Rarity Points',
    rankCount: 'Total Passports',
    noPlayers: 'No players on leaderboard',
    noPlayersHint: 'Registered profiles will appear here automatically.',
    youTag: '· You',
    yourCollectionTag: 'Your collection',
    playerCollectionTag: 'Player collection',
    friendEmptyTitle: 'has no passports yet',
    friendEmptySubtitle: 'Passports they add will appear here.',
    profileSection: 'Profile',
    usernameLabel: 'Username',
    saveUsername: 'Save username',
    usernameSaved: 'Username updated.',
    errShortUsername: 'Enter at least 2 characters.',
    errUsernameTaken: 'Username already taken.',
    dangerZone: 'Danger zone',
    deleteAccountTitle: 'Delete account',
    deleteAccountDesc: 'Permanently deletes your account, profile, saved passports, and uploaded cover images.',
    deleteAccountConfirmPrompt: 'Are you sure? This action cannot be undone.',
    confirmDeleteAccount: 'Confirm deletion',
    deletingAccount: 'Deleting account...',
    errDeleteAccountMissingRpc: 'Supabase RPC "delete_own_account" is missing or unauthorized.',
  },
};

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved === 'en' ? 'en' : 'it';
    } catch {
      return 'it';
    }
  });

  useEffect(() => {
    document.documentElement.lang = language;
    try {
      localStorage.setItem(STORAGE_KEY, language);
    } catch {
      // Ignore storage failures in restricted contexts
    }
  }, [language]);

  const t = useCallback(
    (key) => TRANSLATIONS[language]?.[key] ?? TRANSLATIONS.it[key] ?? key,
    [language]
  );

  const translateContinent = useCallback(
    (continent) => {
      if (!continent) return '—';
      return language === 'en' ? CONTINENT_EN[continent] || continent : continent;
    },
    [language]
  );

  return (
    <LanguageContext.Provider value={{ language, setLanguage: setLanguageState, t, translateContinent }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}

export function LanguageToggle() {
  const { language, setLanguage } = useLanguage();
  return (
    <div role="group" aria-label="Language" className="inline-flex p-0.5 rounded-sm bg-surface-container-lowest border border-outline-variant shrink-0">
      {['it', 'en'].map((code) => (
        <button
          key={code}
          type="button"
          onClick={() => setLanguage(code)}
          aria-pressed={language === code}
          className={`px-2 py-1 rounded-sm font-mono text-mono-sm uppercase transition-colors duration-state-change ease-state-change ${
            language === code ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:text-on-surface'
          }`}
        >
          {code}
        </button>
      ))}
    </div>
  );
}

import { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, ChevronDown, Crop, Search, Upload, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useLanguage } from '../lib/i18n';
import ImageCropper from './ImageCropper';
import CountryFlag from './CountryFlag';

export default function UploadModal({ isOpen, onClose, catalog, catalogLoading = false, session, onSuccess }) {
  const { t, translateContinent } = useLanguage();
  const [searchText, setSearchText] = useState('');
  const [selectedPassport, setSelectedPassport] = useState(null);
  const [listboxOpen, setListboxOpen] = useState(false);
  const [rawFile, setRawFile] = useState(null);
  const [croppedFile, setCroppedFile] = useState(null);
  const [ratioMode, setRatioMode] = useState('person');
  const [isCropping, setIsCropping] = useState(false);
  const [previewUrl, setPreviewUrl] = useState('');
  const [nota, setNota] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const comboboxRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!isOpen) {
      setSearchText('');
      setSelectedPassport(null);
      setListboxOpen(false);
      setRawFile(null);
      setCroppedFile(null);
      setRatioMode('person');
      setIsCropping(false);
      setPreviewUrl('');
      setNota('');
      setFeedback({ type: '', text: '' });
      setSubmitting(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!croppedFile) {
      setPreviewUrl('');
      return;
    }
    const url = URL.createObjectURL(croppedFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [croppedFile]);

  useEffect(() => {
    const onOutside = (e) => comboboxRef.current && !comboboxRef.current.contains(e.target) && setListboxOpen(false);
    const onEscape = (e) => e.key === 'Escape' && !submitting && (listboxOpen ? setListboxOpen(false) : onClose());
    document.addEventListener('mousedown', onOutside);
    if (isOpen) document.addEventListener('keydown', onEscape);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onEscape);
    };
  }, [isOpen, listboxOpen, submitting, onClose]);

  const filteredCountries = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    if (!q) return catalog;
    return catalog.filter((c) =>
      (c.paese || '').toLowerCase().includes(q) ||
      (c.continente || '').toLowerCase().includes(q) ||
      translateContinent(c.continente).toLowerCase().includes(q) ||
      (c.codice_iso || '').toLowerCase().includes(q)
    );
  }, [catalog, searchText, translateContinent]);

  if (!isOpen) return null;

  const handleFileSelect = (file) => {
    if (!file || !file.type.startsWith('image/')) {
      setFeedback({ type: 'error', text: t('errInvalidImage') });
      return;
    }
    setRawFile(file);
    setCroppedFile(null);
    setIsCropping(true);
    setFeedback({ type: '', text: '' });
  };

  async function handleSubmit(e) {
    e.preventDefault();
    const matched = selectedPassport || catalog.find((c) => c.paese?.toLowerCase() === searchText.trim().toLowerCase());
    if (!matched) return setFeedback({ type: 'error', text: t('errSelectCountry') });
    if (!croppedFile) return setFeedback({ type: 'error', text: t('errSelectCover') });

    setSubmitting(true);
    setFeedback({ type: '', text: '' });
    const filePath = `${session.user.id}/${Date.now()}.jpg`;
    const cleanNote = nota.trim();

    try {
      const { error: uploadErr } = await supabase.storage
        .from('copertine')
        .upload(filePath, croppedFile, { contentType: 'image/jpeg', upsert: false });
      if (uploadErr) throw uploadErr;

      const { data: { publicUrl } } = supabase.storage.from('copertine').getPublicUrl(filePath);
      const { error: insertErr } = await supabase
        .from('collezioni')
        .insert({
          user_id: session.user.id,
          passport_id: matched.id,
          foto_url: publicUrl,
          nota: cleanNote || null,
        });

      if (insertErr) {
        await supabase.storage.from('copertine').remove([filePath]);
        if (insertErr.code === '23505') {
          setFeedback({ type: 'error', text: t('errDuplicatePassport') });
          return;
        }
        throw insertErr;
      }

      await onSuccess();
      onClose();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err?.message ? `${t('errSavePassport')} (${err.message})` : t('errSavePassport'),
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-20 bg-black/60 flex items-center justify-center p-gutter-sm sm:p-gutter-lg">
      <div role="dialog" aria-modal="true" aria-labelledby="modal-title" className="w-full max-w-[560px] max-h-[92dvh] theme-modal-surface border border-outline-variant rounded flex flex-col overflow-hidden shadow-2xl">
        <header className="px-gutter-md sm:px-gutter-lg py-gutter-md border-b border-outline-variant flex items-center justify-between gap-gutter-md shrink-0">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-mono text-mono-sm text-outline uppercase">{t('newPassportTag')}</span>
            <h2 id="modal-title" className="font-headline text-headline-md text-on-surface">{t('addModalTitle')}</h2>
          </div>
          <button type="button" onClick={onClose} disabled={submitting} aria-label={t('close')} className="inline-flex items-center justify-center w-11 h-11 sm:w-9 sm:h-9 rounded-sm text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </header>

        <form onSubmit={handleSubmit} className="p-gutter-md sm:p-gutter-lg overflow-y-auto flex-1 flex flex-col gap-gutter-md" noValidate>
          <div className="gold-callout px-gutter-md py-gutter-sm rounded-sm border font-body text-body-sm leading-snug">
            {t('authenticShotBanner')}
          </div>

          <div ref={comboboxRef} className="relative flex flex-col gap-gutter-xs">
            <label htmlFor="country-search-input" className="font-label text-label-sm text-on-surface-variant">{t('countryLabel')}</label>
            <div className="relative flex items-center">
              {selectedPassport?.codice_iso ? (
                <span className="absolute left-3 pointer-events-none flex items-center">
                  <CountryFlag isoCode={selectedPassport.codice_iso} />
                </span>
              ) : (
                <Search className="w-[18px] h-[18px] text-outline absolute left-3 pointer-events-none" aria-hidden="true" />
              )}
              <input id="country-search-input" type="text" role="combobox" aria-expanded={listboxOpen} aria-controls="country-listbox" aria-autocomplete="list" placeholder={t('countryPlaceholder')} autoComplete="off" value={searchText} onFocus={() => setListboxOpen(true)} onChange={(e) => { setSearchText(e.target.value); setSelectedPassport(null); setListboxOpen(true); }} className="w-full min-h-11 pl-10 pr-10 py-gutter-sm rounded-sm bg-surface-container-lowest border border-outline-variant text-on-surface placeholder:text-outline font-body text-body-md transition-colors duration-state-change ease-state-change hover:border-outline focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none" />
              <button type="button" onClick={() => setListboxOpen((p) => !p)} aria-label={t('openCountryList')} className="absolute right-1 inline-flex items-center justify-center w-9 h-9 rounded-sm text-on-surface-variant hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                <ChevronDown className="w-[18px] h-[18px]" aria-hidden="true" />
              </button>
            </div>
            {listboxOpen && (
              <ul id="country-listbox" role="listbox" className="absolute top-full left-0 right-0 mt-1 z-30 max-h-48 overflow-y-auto theme-modal-surface border border-outline-variant rounded-sm py-gutter-xs shadow-xl">
                {catalogLoading ? (
                  <li className="px-gutter-md py-gutter-sm font-body text-body-sm text-outline">{t('loadingCountries')}</li>
                ) : catalog.length === 0 ? (
                  <li className="px-gutter-md py-gutter-sm font-body text-body-sm text-error">{t('catalogBlocked')}</li>
                ) : filteredCountries.length === 0 ? (
                  <li className="px-gutter-md py-gutter-sm font-body text-body-sm text-outline">{t('noCountryFound')}</li>
                ) : filteredCountries.map((country) => (
                  <li key={country.id} role="option" aria-selected={selectedPassport?.id === country.id} onMouseDown={(e) => { e.preventDefault(); setSelectedPassport(country); setSearchText(country.paese); setListboxOpen(false); setFeedback({ type: '', text: '' }); }} className="px-gutter-md py-gutter-sm min-h-11 flex items-center justify-between gap-gutter-sm cursor-pointer font-body text-body-md text-on-surface hover:bg-surface-container-high">
                    <span className="flex items-center gap-gutter-sm min-w-0">
                      <CountryFlag isoCode={country.codice_iso} />
                      <span className="truncate">{country.paese}</span>
                    </span>
                    <span className="font-mono text-mono-sm text-outline shrink-0">{translateContinent(country.continente)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-on-surface-variant">{t('coverLabel')}</span>

            {isCropping && rawFile ? (
              <ImageCropper
                file={rawFile}
                onConfirm={(resultFile, chosenRatio) => {
                  setCroppedFile(resultFile);
                  if (chosenRatio) setRatioMode(chosenRatio);
                  setIsCropping(false);
                }}
                onCancel={() => {
                  setIsCropping(false);
                  if (!croppedFile) setRawFile(null);
                }}
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-gutter-md items-stretch">
                <div className="sm:col-span-5 flex flex-col items-center justify-center gap-gutter-xs">
                  <div
                    className={`w-full max-w-[144px] sm:max-w-[164px] bg-surface-container-lowest border border-outline-variant rounded-sm overflow-hidden flex flex-col items-center justify-center ${
                      ratioMode === 'person' ? 'aspect-[4/5]' : 'aspect-[88/125]'
                    }`}
                  >
                    {previewUrl ? (
                      <img src={previewUrl} alt={t('coverLabel')} className="w-full h-full object-cover" />
                    ) : (
                      <div className="p-gutter-md flex flex-col items-center justify-center text-center gap-gutter-xs">
                        <BookOpen className="w-6 h-6 text-outline" aria-hidden="true" />
                        <span className="font-mono text-mono-sm text-outline">4:5</span>
                      </div>
                    )}
                  </div>
                  {rawFile && croppedFile && (
                    <button
                      type="button"
                      onClick={() => setIsCropping(true)}
                      className="inline-flex items-center gap-1 px-gutter-sm min-h-9 rounded-sm bg-surface-container border border-outline-variant font-label text-label-sm text-on-surface-variant hover:text-on-surface hover:border-outline"
                    >
                      <Crop className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t('editCrop')}</span>
                    </button>
                  )}
                </div>

                <div className="sm:col-span-7 flex flex-col">
                  <label
                    htmlFor="cover-file-input"
                    onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={(e) => { e.preventDefault(); setIsDragging(false); if (e.dataTransfer.files?.[0]) handleFileSelect(e.dataTransfer.files[0]); }}
                    className={`flex-1 min-h-[140px] sm:min-h-[180px] border border-dashed rounded-sm p-gutter-md sm:p-gutter-lg flex flex-col items-center justify-center text-center gap-gutter-sm cursor-pointer transition-colors duration-state-change ease-state-change focus-within:ring-2 focus-within:ring-primary ${isDragging ? 'border-primary bg-surface-container' : 'bg-surface-container-lowest border-outline hover:border-primary'}`}
                  >
                    <Upload className="w-7 h-7 text-primary" aria-hidden="true" />
                    <span className="font-label text-label-lg text-on-surface">
                      {croppedFile ? t('changePhoto') : t('dragImage')}
                    </span>
                    <span className="font-body text-body-sm text-on-surface-variant">{t('browseImage')}</span>
                    {croppedFile && <span className="font-mono text-mono-sm text-outline max-w-full truncate">{croppedFile.name}</span>}
                    <input
                      ref={fileInputRef}
                      id="cover-file-input"
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const chosen = e.target.files?.[0];
                        e.target.value = '';
                        if (chosen) handleFileSelect(chosen);
                      }}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="shot-details-input" className="font-label text-label-sm text-on-surface-variant">
              {t('shotDetailsLabel')}
            </label>
            <input
              id="shot-details-input"
              type="text"
              maxLength={160}
              value={nota}
              onChange={(e) => setNota(e.target.value)}
              placeholder={t('shotDetailsPlaceholder')}
              className="w-full min-h-11 px-gutter-md py-gutter-xs rounded-sm bg-surface-container-lowest border border-outline-variant text-on-surface placeholder:text-outline font-body text-body-md transition-colors duration-state-change ease-state-change hover:border-outline focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
            />
          </div>

          {feedback.text && <p role="alert" className={`font-body text-body-sm ${feedback.type === 'error' ? 'text-error' : 'text-primary'}`}>{feedback.text}</p>}

          <footer className="pt-gutter-md border-t border-outline-variant flex flex-wrap items-center justify-end gap-gutter-sm">
            <button type="button" onClick={onClose} disabled={submitting} className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm min-h-11 rounded-sm bg-surface-container-lowest text-on-surface border border-outline-variant font-label text-label-lg transition-colors duration-state-change ease-state-change hover:border-outline hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
              <span>{t('close')}</span>
            </button>
            <button type="submit" disabled={submitting || isCropping} className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm min-h-11 rounded-sm bg-primary text-on-primary border border-primary font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-primary-container hover:text-on-primary-container hover:border-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-60 disabled:cursor-not-allowed">
              <span>{submitting ? t('saving') : t('saveToCollection')}</span>
            </button>
          </footer>
        </form>
      </div>
    </div>
  );
}

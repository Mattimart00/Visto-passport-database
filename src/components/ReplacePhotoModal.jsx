import { useEffect, useRef, useState } from 'react';
import { Camera, Crop, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { extractStoragePath } from '../lib/scoring';
import { useLanguage } from '../lib/i18n';
import ImageCropper from './ImageCropper';

export default function ReplacePhotoModal({ item, initialFile, session, onClose, onSuccess }) {
  const { t } = useLanguage();
  const [rawFile, setRawFile] = useState(initialFile || null);
  const [croppedFile, setCroppedFile] = useState(null);
  const [ratioMode, setRatioMode] = useState('person');
  const [isCropping, setIsCropping] = useState(Boolean(initialFile));
  const [previewUrl, setPreviewUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const pickerRef = useRef(null);

  useEffect(() => {
    setRawFile(initialFile || null);
    setCroppedFile(null);
    setRatioMode('person');
    setIsCropping(Boolean(initialFile));
    setError('');
    setSubmitting(false);
  }, [item?.id, initialFile]);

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
    if (!item) return;
    const onEscape = (e) => e.key === 'Escape' && !submitting && onClose();
    document.addEventListener('keydown', onEscape);
    return () => document.removeEventListener('keydown', onEscape);
  }, [item, submitting, onClose]);

  if (!item) return null;

  const countryName = item.catalogo_master?.paese || 'Passaporto';

  function handleFilePicked(file) {
    if (!file || !file.type.startsWith('image/')) {
      setError(t('errInvalidImage'));
      return;
    }
    setRawFile(file);
    setCroppedFile(null);
    setIsCropping(true);
    setError('');
  }

  async function handleSave() {
    if (!croppedFile || submitting) return;
    setSubmitting(true);
    setError('');
    const newPath = `${session.user.id}/${Date.now()}.jpg`;

    try {
      const { error: uploadErr } = await supabase.storage
        .from('copertine')
        .upload(newPath, croppedFile, { contentType: 'image/jpeg', upsert: false });
      if (uploadErr) throw uploadErr;

      const { data: { publicUrl } } = supabase.storage.from('copertine').getPublicUrl(newPath);

      const { data: updatedRows, error: updateErr } = await supabase
        .from('collezioni')
        .update({ foto_url: publicUrl })
        .eq('id', item.id)
        .eq('user_id', session.user.id)
        .select('id');

      if (updateErr) {
        await supabase.storage.from('copertine').remove([newPath]);
        throw updateErr;
      }

      if (!updatedRows || updatedRows.length === 0) {
        await supabase.storage.from('copertine').remove([newPath]);
        throw new Error('Permesso negato o policy UPDATE mancante su collezioni.');
      }

      const oldPath = extractStoragePath(item.foto_url);
      if (oldPath && oldPath !== newPath) {
        await supabase.storage.from('copertine').remove([oldPath]);
      }

      onSuccess(item.id, publicUrl);
      onClose();
    } catch (err) {
      setError(err?.message ? `${t('errReplacePhoto')} (${err.message})` : t('errReplacePhoto'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      onMouseDown={(e) => e.target === e.currentTarget && !submitting && onClose()}
      className="fixed inset-0 z-40 theme-modal-backdrop flex items-center justify-center p-gutter-sm sm:p-gutter-lg"
    >
      <div role="dialog" aria-modal="true" aria-labelledby="replace-modal-title" className="w-full max-w-[480px] max-h-[92dvh] bg-surface-container-low theme-modal-surface border border-outline-variant rounded flex flex-col overflow-hidden">
        <header className="px-gutter-md sm:px-gutter-lg py-gutter-md border-b border-outline-variant flex items-center justify-between gap-gutter-md shrink-0">
          <div className="flex flex-col gap-gutter-xs min-w-0">
            <span className="font-mono text-mono-sm text-outline uppercase truncate">{countryName}</span>
            <h2 id="replace-modal-title" className="font-headline text-headline-md text-on-surface">{t('replacePhotoTitle')}</h2>
          </div>
          <button type="button" onClick={onClose} disabled={submitting} aria-label={t('close')} className="inline-flex items-center justify-center w-11 h-11 sm:w-9 sm:h-9 rounded-sm text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors shrink-0">
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </header>

        <div className="p-gutter-md sm:p-gutter-lg overflow-y-auto flex-1 flex flex-col gap-gutter-md">
          <p className="font-body text-body-sm text-on-surface-variant">{t('replacePhotoDesc')}</p>

          <input
            ref={pickerRef}
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(e) => {
              const chosen = e.target.files?.[0];
              e.target.value = '';
              if (chosen) handleFilePicked(chosen);
            }}
          />

          {isCropping && rawFile ? (
            <ImageCropper
              file={rawFile}
              cancelLabel={t('changePhoto')}
              onConfirm={(resultFile, chosenRatio) => {
                setCroppedFile(resultFile);
                if (chosenRatio) setRatioMode(chosenRatio);
                setIsCropping(false);
              }}
              onCancel={() => pickerRef.current?.click()}
            />
          ) : (
            <div className="flex flex-col items-center gap-gutter-md">
              {previewUrl && (
                <div
                  className={`w-full max-w-[180px] rounded-sm overflow-hidden border border-outline-variant bg-surface-container-lowest ${
                    ratioMode === 'person' ? 'aspect-[4/5]' : 'aspect-[88/125]'
                  }`}
                >
                  <img src={previewUrl} alt={countryName} className="w-full h-full object-cover" />
                </div>
              )}
              <div className="flex flex-wrap items-center justify-center gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => pickerRef.current?.click()}
                  disabled={submitting}
                  className="inline-flex items-center gap-gutter-xs px-gutter-md min-h-11 sm:min-h-10 rounded-sm bg-surface-container-lowest border border-outline-variant text-on-surface font-label text-label-sm hover:border-outline"
                >
                  <Camera className="w-4 h-4 text-primary" aria-hidden="true" />
                  <span>{croppedFile ? t('changePhoto') : t('chooseOrTakePhoto')}</span>
                </button>
                {rawFile && croppedFile && (
                  <button
                    type="button"
                    onClick={() => setIsCropping(true)}
                    disabled={submitting}
                    className="inline-flex items-center gap-gutter-xs px-gutter-md min-h-11 sm:min-h-10 rounded-sm bg-surface-container-lowest border border-outline-variant text-on-surface font-label text-label-sm hover:border-outline"
                  >
                    <Crop className="w-4 h-4" aria-hidden="true" />
                    <span>{t('editCrop')}</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {error && <p role="alert" className="font-body text-body-sm text-error">{error}</p>}

          <footer className="pt-gutter-md border-t border-outline-variant flex flex-wrap items-center justify-end gap-gutter-sm">
            <button type="button" onClick={onClose} disabled={submitting} className="px-gutter-lg py-gutter-sm min-h-11 rounded-sm bg-surface-container-lowest text-on-surface border border-outline-variant font-label text-label-lg hover:border-outline">
              {t('cancel')}
            </button>
            <button type="button" onClick={handleSave} disabled={submitting || isCropping || !croppedFile} className="px-gutter-lg py-gutter-sm min-h-11 rounded-sm bg-primary text-on-primary border border-primary font-label text-label-lg hover:bg-primary-container hover:text-on-primary-container disabled:opacity-60 disabled:cursor-not-allowed">
              {submitting ? t('replacingPhoto') : t('saveNewPhoto')}
            </button>
          </footer>
        </div>
      </div>
    </div>
  );
}

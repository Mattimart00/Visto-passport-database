import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Globe from 'react-globe.gl';
import * as THREE from 'three';
import { Globe2, Loader2, RefreshCw } from 'lucide-react';
import { useLanguage } from '../lib/i18n';
import LightboxModal from './LightboxModal';

const GEOJSON_URL =
  'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_admin_0_countries.geojson';

const RARITY_GOLD_FILLS = {
  1: 'rgba(234, 179, 8, 0.55)',
  2: 'rgba(234, 179, 8, 0.72)',
  3: 'rgba(245, 158, 11, 0.85)',
  4: 'rgba(251, 191, 36, 0.98)',
};

const ADM0_TO_ISO2 = {
  FRA: 'FR',
  NOR: 'NO',
  KOS: 'XK',
};

let cachedCountries = null;

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function resolveFeatureIso2(feature, catalogByName) {
  const props = feature?.properties || {};
  const primary = String(props.ISO_A2 || '').trim().toUpperCase();
  if (primary && primary !== '-99' && primary.length === 2) {
    return primary;
  }

  const adm0 = String(props.ADM0_A3 || '').trim().toUpperCase();
  if (ADM0_TO_ISO2[adm0]) {
    return ADM0_TO_ISO2[adm0];
  }

  const eh = String(props.ISO_A2_EH || '').trim().toUpperCase();
  if (eh && eh !== '-99' && eh.length === 2) {
    return eh;
  }

  const candidateNames = [props.ADMIN, props.NAME, props.NAME_LONG, props.SOVEREIGNT]
    .filter(Boolean)
    .map((n) => String(n).trim().toLowerCase());

  for (const name of candidateNames) {
    const matched = catalogByName.get(name);
    if (matched?.codice_iso) {
      return String(matched.codice_iso).trim().toUpperCase();
    }
  }

  return '';
}

export default function GlobeView({ allCollections, catalog, profiles, currentUserId }) {
  const { t } = useLanguage();
  const containerRef = useRef(null);
  const globeRef = useRef(null);
  const toastTimerRef = useRef(null);

  const [countries, setCountries] = useState(() => cachedCountries || []);
  const [geoLoading, setGeoLoading] = useState(() => !cachedCountries);
  const [geoError, setGeoError] = useState(false);
  const [viewMode, setViewMode] = useState('mine');
  const [size, setSize] = useState({ width: 640, height: 520 });
  const [lightboxEntry, setLightboxEntry] = useState(null);
  const [toastMsg, setToastMsg] = useState('');

  const globeMaterial = useMemo(
    () =>
      new THREE.MeshPhongMaterial({
        color: new THREE.Color('#0f172a'),
        emissive: new THREE.Color('#070b14'),
        specular: new THREE.Color('#1e293b'),
        shininess: 18,
      }),
    []
  );

  useEffect(() => {
    return () => {
      globeMaterial.dispose();
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, [globeMaterial]);

  const loadGeoJson = useCallback(async () => {
    if (cachedCountries) {
      setCountries(cachedCountries);
      setGeoLoading(false);
      setGeoError(false);
      return;
    }
    setGeoLoading(true);
    setGeoError(false);
    try {
      const res = await fetch(GEOJSON_URL);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const features = Array.isArray(json?.features) ? json.features : [];
      cachedCountries = features;
      setCountries(features);
    } catch {
      setGeoError(true);
    } finally {
      setGeoLoading(false);
    }
  }, []);

  useEffect(() => {
    loadGeoJson();
  }, [loadGeoJson]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      const nextW = Math.max(280, Math.floor(rect.width));
      const nextH = Math.max(420, Math.floor(rect.height));
      setSize((prev) => (prev.width === nextW && prev.height === nextH ? prev : { width: nextW, height: nextH }));
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const profilesMap = useMemo(
    () => new Map(profiles.map((p) => [p.id, p.username || 'Giocatore'])),
    [profiles]
  );

  const { catalogByIso, catalogByName } = useMemo(() => {
    const byIso = new Map();
    const byName = new Map();
    catalog.forEach((entry) => {
      if (entry.codice_iso) byIso.set(String(entry.codice_iso).trim().toUpperCase(), entry);
      if (entry.paese) byName.set(String(entry.paese).trim().toLowerCase(), entry);
    });
    return { catalogByIso: byIso, catalogByName: byName };
  }, [catalog]);

  const ownedByIso = useMemo(() => {
    const map = new Map();
    const sorted = [...allCollections].sort((a, b) => {
      if (viewMode === 'group') {
        const aIsMine = a.user_id === currentUserId ? 0 : 1;
        const bIsMine = b.user_id === currentUserId ? 0 : 1;
        if (aIsMine !== bIsMine) return aIsMine - bIsMine;
      }
      return new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime();
    });

    for (const entry of sorted) {
      if (viewMode === 'mine' && entry.user_id !== currentUserId) continue;
      const iso = String(entry.catalogo_master?.codice_iso || '').trim().toUpperCase();
      if (!iso) continue;
      if (!map.has(iso)) {
        map.set(iso, entry);
      }
    }
    return map;
  }, [allCollections, viewMode, currentUserId]);

  const enrichedCountries = useMemo(() => {
    return countries.map((feature) => ({
      ...feature,
      __iso2: resolveFeatureIso2(feature, catalogByName),
    }));
  }, [countries, catalogByName]);

  function showUnownedToast() {
    setToastMsg(t('globeNotCapturedToast'));
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(''), 2400);
  }

  function handleGlobeReady() {
    const globe = globeRef.current;
    if (!globe) return;
    globe.pointOfView({ lat: 28, lng: 12, altitude: 2.1 }, 0);
    const controls = globe.controls?.();
    if (controls) {
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      controls.minDistance = 140;
      controls.maxDistance = 480;
    }
  }

  function getCountryInfo(feature) {
    const iso2 = feature?.__iso2 || '';
    const ownedEntry = iso2 ? ownedByIso.get(iso2) : null;
    const catalogMeta = ownedEntry?.catalogo_master || (iso2 ? catalogByIso.get(iso2) : null);
    const name = catalogMeta?.paese || feature?.properties?.ADMIN || feature?.properties?.NAME || iso2 || '—';
    const rarity = catalogMeta?.rarita ? Math.max(1, Math.min(4, Number(catalogMeta.rarita))) : null;
    return { iso2, ownedEntry, catalogMeta, name, rarity };
  }

  return (
    <div className="flex flex-col gap-gutter-md">
      <div
        ref={containerRef}
        className="relative w-full h-[64dvh] min-h-[440px] max-h-[680px] bg-[#0b1120] border border-outline-variant rounded overflow-hidden flex items-center justify-center"
      >
        <div className="absolute top-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-gutter-sm pointer-events-none">
          <div
            role="group"
            aria-label={t('tabGlobe')}
            className="pointer-events-auto inline-flex p-1 rounded-sm bg-surface-container-lowest/95 border border-outline-variant"
          >
            <button
              type="button"
              onClick={() => setViewMode('mine')}
              aria-pressed={viewMode === 'mine'}
              className={`px-gutter-md py-1.5 min-h-[38px] rounded-sm font-label text-label-sm transition-colors duration-state-change ease-state-change whitespace-nowrap ${
                viewMode === 'mine' ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {t('globeMyCollection')}
            </button>
            <button
              type="button"
              onClick={() => setViewMode('group')}
              aria-pressed={viewMode === 'group'}
              className={`px-gutter-md py-1.5 min-h-[38px] rounded-sm font-label text-label-sm transition-colors duration-state-change ease-state-change whitespace-nowrap ${
                viewMode === 'group' ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {t('globeGroupMap')}
            </button>
          </div>

          <div className="pointer-events-auto px-gutter-md py-1.5 rounded-sm bg-surface-container-lowest/95 border border-outline-variant flex items-center gap-gutter-md font-mono text-mono-sm text-on-surface-variant tabular-nums">
            <span className="flex items-center gap-gutter-xs">
              <Globe2 className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
              <strong className="text-on-surface">{ownedByIso.size}</strong> {t('globeCountriesCount')}
            </span>
            <span className="hidden sm:inline text-outline" aria-hidden="true">·</span>
            <div className="hidden sm:flex items-center gap-2">
              <span className="text-outline">{t('globeRarityLegend')}</span>
              {[1, 2, 3, 4].map((r) => (
                <span key={r} className="inline-flex items-center gap-1">
                  <span
                    className="w-2.5 h-2.5 rounded-[2px] border border-amber-300/60"
                    style={{ backgroundColor: RARITY_GOLD_FILLS[r] }}
                    aria-hidden="true"
                  />
                  <span>{r}★</span>
                </span>
              ))}
            </div>
          </div>
        </div>

        {geoLoading ? (
          <div className="flex flex-col items-center justify-center gap-gutter-sm text-center p-gutter-lg">
            <Loader2 className="w-7 h-7 text-primary animate-spin" aria-hidden="true" />
            <p className="font-mono text-mono-sm text-on-surface-variant">{t('globeLoading')}</p>
          </div>
        ) : geoError ? (
          <div className="flex flex-col items-center justify-center gap-gutter-md text-center p-gutter-lg">
            <p className="font-body text-body-md text-error">{t('globeGeoError')}</p>
            <button
              type="button"
              onClick={loadGeoJson}
              className="inline-flex items-center gap-gutter-xs px-gutter-md min-h-11 rounded-sm bg-surface-container border border-outline-variant text-on-surface font-label text-label-sm hover:border-outline"
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              <span>{t('retry')}</span>
            </button>
          </div>
        ) : (
          <Globe
            ref={globeRef}
            width={size.width}
            height={size.height}
            backgroundColor="rgba(0,0,0,0)"
            globeMaterial={globeMaterial}
            showAtmosphere
            atmosphereColor="#eab308"
            atmosphereAltitude={0.14}
            polygonsData={enrichedCountries}
            polygonAltitude={(feature) => (getCountryInfo(feature).ownedEntry ? 0.025 : 0.006)}
            polygonCapColor={(feature) => {
              const { ownedEntry, rarity } = getCountryInfo(feature);
              if (!ownedEntry) return 'rgba(30, 41, 59, 0.65)';
              return RARITY_GOLD_FILLS[rarity || 1] || RARITY_GOLD_FILLS[1];
            }}
            polygonSideColor={(feature) =>
              getCountryInfo(feature).ownedEntry ? 'rgba(253, 224, 71, 0.25)' : 'rgba(15, 23, 42, 0.35)'
            }
            polygonStrokeColor={(feature) =>
              getCountryInfo(feature).ownedEntry ? '#fde047' : 'rgba(148, 163, 184, 0.25)'
            }
            polygonLabel={(feature) => {
              const { ownedEntry, name, rarity } = getCountryInfo(feature);
              const stars = rarity ? `${'★'.repeat(rarity)}${'☆'.repeat(4 - rarity)}` : '';
              const status = ownedEntry ? t('globeOwnedStatus') : t('globeMissingStatus');
              return `<div style="background:#0C0E15;border:1px solid ${
                ownedEntry ? '#fde047' : '#434654'
              };border-radius:6px;padding:8px 10px;color:#E2E2EC;font-family:'Instrument Sans',sans-serif;font-size:12px;line-height:1.4;box-shadow:0 8px 24px rgba(0,0,0,0.45);max-width:240px;">
                <div style="font-weight:600;font-size:13px;color:${ownedEntry ? '#fde047' : '#E2E2EC'};">${escapeHtml(name)}</div>
                ${stars ? `<div style="color:#B4C5FF;font-size:11px;margin-top:2px;">${stars}</div>` : ''}
                <div style="color:${ownedEntry ? '#E2E2EC' : '#8D90A0'};font-size:11px;margin-top:3px;">${escapeHtml(status)}</div>
              </div>`;
            }}
            onPolygonClick={(feature) => {
              const { ownedEntry } = getCountryInfo(feature);
              if (ownedEntry) {
                const ownerUsername = profilesMap.get(ownedEntry.user_id) || 'Giocatore';
                setLightboxEntry({ item: ownedEntry, ownerUsername });
              } else {
                showUnownedToast();
              }
            }}
            onGlobeReady={handleGlobeReady}
          />
        )}

        {toastMsg && (
          <div
            role="status"
            aria-live="polite"
            className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 px-gutter-md py-gutter-xs rounded-sm bg-surface-container-lowest/95 border border-outline-variant font-label text-label-sm text-on-surface-variant whitespace-nowrap shadow-lg"
          >
            {toastMsg}
          </div>
        )}
      </div>

      <LightboxModal
        item={lightboxEntry?.item || null}
        ownerUsername={lightboxEntry?.ownerUsername}
        onClose={() => setLightboxEntry(null)}
      />
    </div>
  );
}

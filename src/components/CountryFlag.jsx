import { useEffect, useState } from 'react';

export function isoToFlagEmoji(isoCode) {
  const code = String(isoCode || '').trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) return '🏳️';
  const offset = 127397;
  return String.fromCodePoint(...[...code].map((char) => char.charCodeAt(0) + offset));
}

export default function CountryFlag({ isoCode, className = '' }) {
  const normalized = String(isoCode || '').trim().toLowerCase();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [normalized]);

  if (!/^[a-z]{2}$/.test(normalized)) {
    return null;
  }

  if (failed) {
    return (
      <span
        aria-hidden="true"
        className={`inline-flex items-center justify-center w-5 h-3.5 text-[13px] leading-none shrink-0 ${className}`}
      >
        {isoToFlagEmoji(normalized)}
      </span>
    );
  }

  return (
    <img
      src={`https://flagcdn.com/w40/${normalized}.png`}
      alt=""
      aria-hidden="true"
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`w-5 h-3.5 object-cover inline-block shrink-0 rounded-xs shadow-xs ${className}`}
    />
  );
}

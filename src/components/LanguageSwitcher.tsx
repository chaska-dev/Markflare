// Small language dropdown. Defaults to English; persists in localStorage.
import React, { useState, useRef, useEffect } from 'react';
import { useLanguage, LANGUAGES, type Language } from '../i18n/LanguageContext';
import { GlobeIcon } from './Icons';

interface Props {
  direction?: 'up' | 'down';
  align?: 'left' | 'right';
}

export function LanguageSwitcher({ direction = 'up', align = 'left' }: Props) {
  const { language, setLanguage, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  const choose = (lang: Language) => {
    setLanguage(lang);
    setOpen(false);
  };

  return (
    <div className={`lang-switcher lang-switcher--${direction} lang-switcher--align-${align}`} ref={wrapperRef}>
      <button
        type="button"
        className="lang-switcher-trigger"
        onClick={() => setOpen(o => !o)}
        aria-label={t('lang.label')}
        aria-expanded={open}
        title={t('lang.label')}
      >
        <GlobeIcon size={14} />
        <span className="lang-switcher-code">{language.toUpperCase()}</span>
      </button>
      {open && (
        <div className="lang-switcher-menu" role="menu">
          {LANGUAGES.map(({ code, label, htmlLang }) => (
            <button
              key={code}
              type="button"
              className={`lang-switcher-item${language === code ? ' is-active' : ''}`}
              onClick={() => choose(code)}
              role="menuitemradio"
              aria-checked={language === code}
            >
              <span className="lang-switcher-item-code">{code.toUpperCase()}</span>
              <span lang={htmlLang}>{label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

"use client";

import { DEFAULT_LOCALE, type Locale, useI18n } from "../i18n";

type ElectronWindowApi = {
  windowMinimize: () => void;
  windowMaximize: () => void;
  windowClose: () => void;
};

const getElectronApi = () => {
  if (typeof window === "undefined") return undefined;
  return (window as Window & { electron?: ElectronWindowApi }).electron;
};

export default function Titlebar() {
  const { locale, setLocale, dict } = useI18n();

  const handleMinimize = () => {
    const electron = getElectronApi();
    if (electron) electron.windowMinimize();
  };

  const handleMaximize = () => {
    const electron = getElectronApi();
    if (electron) electron.windowMaximize();
  };

  const handleClose = () => {
    const electron = getElectronApi();
    if (electron) electron.windowClose();
  };

  return (
    <div className="titlebar">
      <div className="titlebar-brand">
        <span className="material-symbols-outlined">shield</span>
        Defcon
      </div>
      <div style={{ flex: 1 }} />
      <div className="titlebar-controls">
        <div className="language-switch" title={dict.titlebar.language} aria-label={dict.titlebar.language}>
          {(["en", "ru"] as Locale[]).map((item) => (
            <button
              key={item}
              type="button"
              className={locale === item ? "active" : ""}
              onClick={() => setLocale(item)}
              aria-pressed={locale === item}
            >
              {item === DEFAULT_LOCALE ? "EN" : "RU"}
            </button>
          ))}
        </div>
        <button className="titlebar-btn" title={dict.titlebar.minimize} onClick={handleMinimize}>
          <span className="material-symbols-outlined">remove</span>
        </button>
        <button className="titlebar-btn" title={dict.titlebar.maximize} onClick={handleMaximize}>
          <span className="material-symbols-outlined">crop_square</span>
        </button>
        <button className="titlebar-btn close" title={dict.titlebar.close} onClick={handleClose}>
          <span className="material-symbols-outlined">close</span>
        </button>
      </div>
    </div>
  );
}

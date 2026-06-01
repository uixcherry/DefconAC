"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";

export type Locale = "en" | "ru";

export const DEFAULT_LOCALE: Locale = "en";

const en = {
  titlebar: {
    language: "Language",
    minimize: "Minimize",
    maximize: "Maximize",
    close: "Close",
  },
  nav: {
    welcome: "Home",
    scan: "Scan",
    dashboard: "Dashboard",
    report: "Report",
    steam: "Steam Accounts",
    activity: "Recent Activity",
    devices: "Devices",
    export: "Export",
    settings: "Settings",
  },
  common: {
    cancel: "Cancel",
    startScan: "Start Scan",
    newScan: "New Scan",
    clean: "Clean",
    findings: "findings",
    score: "Score",
    status: "Status",
    unknown: "Unknown",
  },
  severity: {
    critical: "critical",
    high: "high",
    medium: "medium",
    low: "low",
    info: "info",
    clean: "clean",
  },
  riskStatus: {
    "Critical Risk": "Critical Risk",
    "High Risk": "High Risk",
    "Medium Risk": "Medium Risk",
    "Low Risk": "Low Risk",
  },
  modules: {
    "System Baseline": "System Baseline",
    "EFI Bootkit Analysis": "EFI Bootkit Analysis",
    "Security Posture": "Security Posture",
    "Process Memory": "Process Memory",
    "BYOVD Blocklist": "BYOVD Blocklist",
    "DMA PCIe Topology": "DMA PCIe Topology",
    "VM Introspection": "VM Introspection",
    "Anti-forensics": "Anti-forensics",
    "Unturned File Verification": "Unturned File Verification",
    "Full File System Sweep": "Full File System Sweep",
    "Browser History Intelligence": "Browser History Intelligence",
    "Steam Accounts": "Steam Accounts",
    "Report Generation": "Report Generation",
  },
  modes: {
    quick: {
      label: "Quick Scan",
      shortLabel: "Quick",
      time: "1-3 min",
      desc: "Fast triage for running processes, drivers, Steam data, and Unturned file indicators.",
    },
    standard: {
      label: "Standard",
      shortLabel: "Standard",
      time: "5-10 min",
      desc: "Balanced scan with Unturned installation checks, BYOVD, PCIe topology, and browser signals.",
    },
    deep: {
      label: "Deep Scan",
      shortLabel: "Deep",
      time: "10-30 min",
      desc: "Expanded local sweep across disks, browser artifacts, memory indicators, and game files.",
    },
  },
  welcome: {
    badge: "Local anti-cheat forensic workstation",
    title: "Defcon",
    subtitle: "Fast local triage for Unturned, Steam accounts, driver risk, DMA hardware, and cleanup traces.",
    primaryMetric: "Game focus",
    primaryMetricValue: "Unturned",
    secondaryMetric: "Default language",
    secondaryMetricValue: "English",
    tertiaryMetric: "Network",
    tertiaryMetricValue: "Local-first",
    checksTitle: "Coverage",
    checks: [
      { icon: "sports_esports", text: "Unturned installation and high-risk game files" },
      { icon: "sports_esports", text: "Steam account traces and local game metadata" },
      { icon: "memory", text: "Process memory, hidden threads, and suspicious loaders" },
      { icon: "developer_board", text: "BYOVD drivers, DMA PCIe topology, and device anomalies" },
      { icon: "travel_explore", text: "Browser and download indicators linked to cheat tooling" },
      { icon: "cleaning_services", text: "Anti-forensic cleanup traces and security posture gaps" },
    ],
    privacyTitle: "Privacy boundary",
    privacyText: "The scan runs on this PC. Report export is explicit, and live checks do not upload files.",
    showPrivacy: "Show exclusions",
    hidePrivacy: "Hide exclusions",
    privacyItems: [
      "Passwords, tokens, private messages, and emails",
      "Personal photos, documents, and media content",
      "Raw browser history export or credentials",
      "Remote submission without a manual export action",
    ],
    modesTitle: "Scan profile",
    profileHint: "Recommended for server checks and local forensic review",
    agreement: "Starting a scan authorizes local system and game-file analysis on this device.",
  },
  scan: {
    readyBadge: "Preflight",
    readyTitle: "Ready to scan",
    readySubtitle: "Selected profile",
    profileTitle: "Choose scan profile",
    profileHint: "Each profile runs a different module set. Select the depth before starting.",
    modulesInProfile: "Modules in this profile",
    scopeTitle: "This run will check",
    scopeItems: [
      "Steam library detection and Unturned appmanifest",
      "Unturned root files, managed assemblies, BattlEye folders, plugins, and unusual executables",
      "Driver, DMA, process, browser, and cleanup indicators",
      "A signed exportable report after completion",
    ],
    localNoteTitle: "Local only",
    localNote: "No files leave the machine during scanning. Findings are summarized in memory until you export a report.",
    startTitle: "Start scanner",
    scanningTitle: "Scanning...",
    scanningSubtitle: "scan in progress",
    moduleProgress: "Module Progress",
    liveFindings: "Live Findings",
    noFindings: "Scanning for threats...",
    scanLog: "Detector Log",
    noScanLog: "Detector activity will appear here after the scan starts.",
    skipCurrent: "Skip current check",
    skipPending: "Skipping...",
    skipRequested: "Skip requested",
    skipped: "Skipped",
    completed: "Completed",
    started: "Started",
    detectedFinding: "Finding detected",
    progressUpdate: "Progress",
    analyzing: "Analyzing",
    waitingNext: "Awaiting next module...",
    initializing: "Initializing scan engine...",
    objectsScanned: "objects scanned",
  },
  dashboard: {
    totalFindings: "Total Findings",
    devicesScanned: "Devices Scanned",
    viewAll: "View All",
    viewMap: "View Map",
    exportReport: "Export Report",
    moduleOverview: "Module Overview",
  },
};

type Dictionary = typeof en;

const ru: Dictionary = {
  titlebar: {
    language: "Язык",
    minimize: "Свернуть",
    maximize: "Развернуть",
    close: "Закрыть",
  },
  nav: {
    welcome: "Главная",
    scan: "Сканирование",
    dashboard: "Панель",
    report: "Отчет",
    steam: "Аккаунты Steam",
    activity: "Активность",
    devices: "Устройства",
    export: "Экспорт",
    settings: "Настройки",
  },
  common: {
    cancel: "Отмена",
    startScan: "Начать проверку",
    newScan: "Новая проверка",
    clean: "Чисто",
    findings: "находки",
    score: "Оценка",
    status: "Статус",
    unknown: "Неизвестно",
  },
  severity: {
    critical: "критично",
    high: "высокий",
    medium: "средний",
    low: "низкий",
    info: "инфо",
    clean: "чисто",
  },
  riskStatus: {
    "Critical Risk": "Критический риск",
    "High Risk": "Высокий риск",
    "Medium Risk": "Средний риск",
    "Low Risk": "Низкий риск",
  },
  modules: {
    "System Baseline": "Базовая система",
    "EFI Bootkit Analysis": "Анализ EFI/Bootkit",
    "Security Posture": "Состояние защиты",
    "Process Memory": "Память процессов",
    "BYOVD Blocklist": "BYOVD драйверы",
    "DMA PCIe Topology": "DMA/PCIe топология",
    "VM Introspection": "VM-индикаторы",
    "Anti-forensics": "Антифорензика",
    "Unturned File Verification": "Проверка файлов Unturned",
    "Full File System Sweep": "Полный обход файлов",
    "Browser History Intelligence": "История браузеров",
    "Steam Accounts": "Аккаунты Steam",
    "Report Generation": "Формирование отчета",
  },
  modes: {
    quick: {
      label: "Быстрая проверка",
      shortLabel: "Быстрая",
      time: "1-3 мин",
      desc: "Быстрая оценка процессов, драйверов, Steam-данных и индикаторов файлов Unturned.",
    },
    standard: {
      label: "Стандартная",
      shortLabel: "Стандарт",
      time: "5-10 мин",
      desc: "Сбалансированная проверка установки Unturned, BYOVD, PCIe-топологии и браузерных сигналов.",
    },
    deep: {
      label: "Глубокая проверка",
      shortLabel: "Глубокая",
      time: "10-30 мин",
      desc: "Расширенный локальный обход дисков, браузерных артефактов, памяти и файлов игры.",
    },
  },
  welcome: {
    badge: "Локальная античит-форензика",
    title: "Defcon",
    subtitle: "Быстрая локальная проверка Unturned, Steam-аккаунтов, драйверов, DMA-устройств и следов очистки.",
    primaryMetric: "Фокус игры",
    primaryMetricValue: "Unturned",
    secondaryMetric: "Язык по умолчанию",
    secondaryMetricValue: "Английский",
    tertiaryMetric: "Сеть",
    tertiaryMetricValue: "Локально",
    checksTitle: "Что проверяется",
    checks: [
      { icon: "sports_esports", text: "Установка Unturned и рискованные файлы игры" },
      { icon: "sports_esports", text: "Steam-следы аккаунтов и локальные метаданные игры" },
      { icon: "memory", text: "Память процессов, скрытые потоки и подозрительные загрузчики" },
      { icon: "developer_board", text: "BYOVD драйверы, DMA/PCIe топология и аномалии устройств" },
      { icon: "travel_explore", text: "Браузерные и загрузочные индикаторы, связанные с читами" },
      { icon: "cleaning_services", text: "Следы антифорензики и пробелы в настройках защиты" },
    ],
    privacyTitle: "Граница приватности",
    privacyText: "Проверка выполняется на этом ПК. Экспорт отчета запускается вручную, live-проверки не загружают файлы наружу.",
    showPrivacy: "Показать исключения",
    hidePrivacy: "Скрыть исключения",
    privacyItems: [
      "Пароли, токены, личные сообщения и почта",
      "Личные фото, документы и медиафайлы",
      "Сырой экспорт истории браузера или учетные данные",
      "Удаленная отправка без ручного экспорта",
    ],
    modesTitle: "Профиль проверки",
    profileHint: "Подходит для проверок серверов и локального форензик-ревью",
    agreement: "Запуск проверки разрешает локальный анализ системы и файлов игры на этом устройстве.",
  },
  scan: {
    readyBadge: "Подготовка",
    readyTitle: "Готово к проверке",
    readySubtitle: "Выбранный профиль",
    profileTitle: "Выберите профиль проверки",
    profileHint: "Каждый профиль запускает разный набор модулей. Выберите глубину до старта.",
    modulesInProfile: "Модули в этом профиле",
    scopeTitle: "В этом запуске проверяется",
    scopeItems: [
      "Поиск Steam-библиотеки и appmanifest Unturned",
      "Корневые файлы Unturned, managed assemblies, BattlEye, плагины и необычные исполняемые файлы",
      "Индикаторы драйверов, DMA, процессов, браузера и очистки следов",
      "Экспортируемый отчет после завершения",
    ],
    localNoteTitle: "Только локально",
    localNote: "Файлы не покидают компьютер во время проверки. Находки хранятся в памяти до экспорта отчета.",
    startTitle: "Запустить сканер",
    scanningTitle: "Сканирование...",
    scanningSubtitle: "проверка выполняется",
    moduleProgress: "Прогресс модулей",
    liveFindings: "Находки в реальном времени",
    noFindings: "Идет поиск угроз...",
    scanLog: "Журнал детектов",
    noScanLog: "События детектов появятся здесь после запуска проверки.",
    skipCurrent: "Скипнуть текущую проверку",
    skipPending: "Скипаю...",
    skipRequested: "Запрошен скип",
    skipped: "Пропущено",
    completed: "Завершено",
    started: "Запущено",
    detectedFinding: "Найдена находка",
    progressUpdate: "Прогресс",
    analyzing: "Анализ",
    waitingNext: "Ожидание следующего модуля...",
    initializing: "Инициализация сканера...",
    objectsScanned: "объектов проверено",
  },
  dashboard: {
    totalFindings: "Всего находок",
    devicesScanned: "Устройств проверено",
    viewAll: "Открыть",
    viewMap: "Карта",
    exportReport: "Экспорт отчета",
    moduleOverview: "Обзор модулей",
  },
};

const dictionaries: Record<Locale, Dictionary> = { en, ru };

type I18nContextValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  dict: Dictionary;
};

const I18nContext = createContext<I18nContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(DEFAULT_LOCALE);

  useEffect(() => {
    const storedLocale = window.localStorage.getItem("defcon.locale");
    if (storedLocale === "en" || storedLocale === "ru") {
      const frame = window.requestAnimationFrame(() => setLocaleState(storedLocale));
      return () => window.cancelAnimationFrame(frame);
    }
  }, []);

  const setLocale = (nextLocale: Locale) => {
    setLocaleState(nextLocale);
    window.localStorage.setItem("defcon.locale", nextLocale);
    document.documentElement.lang = nextLocale;
  };

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const value = useMemo<I18nContextValue>(
    () => ({ locale, setLocale, dict: dictionaries[locale] }),
    [locale],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const value = useContext(I18nContext);
  if (!value) {
    throw new Error("useI18n must be used inside LanguageProvider");
  }
  return value;
}

export function translateModule(moduleName: string, dict: Dictionary) {
  return dict.modules[moduleName as keyof Dictionary["modules"]] || moduleName;
}

export function translateRiskStatus(status: string, dict: Dictionary) {
  return dict.riskStatus[status as keyof Dictionary["riskStatus"]] || status;
}

export function translateSeverity(severity: string, dict: Dictionary) {
  return dict.severity[severity as keyof Dictionary["severity"]] || severity;
}

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { translateModule, translateSeverity, useI18n } from "../i18n";

interface Finding {
  id: string;
  title: string;
  severity: string;
  module: string;
  score: number;
}

interface ScanResult {
  overallScore: number;
  status: string;
  findings: Finding[];
}

interface ScanModule {
  id: string;
  name: string;
  icon: string;
  status: "pending" | "active" | "done" | "skipped";
  progress: number;
  findingsCount: number;
}

interface LiveScanScreenProps {
  onScanComplete: (results: object) => void;
  onCancel: () => void;
  scanMode: string;
}

type ScanEventPayload =
  | { event: "scan_started"; scan_id: string; mode: string }
  | { event: "module_started"; module: string }
  | { event: "progress"; module: string; progress: number; objects_scanned?: number }
  | { event: "finding"; finding: Finding }
  | { event: "module_completed"; module: string }
  | { event: "module_skip_requested"; module: string }
  | { event: "module_skipped"; module: string; objects_scanned?: number }
  | { event: "scan_completed"; result: ScanResult }
  | { event: "scan_cancelled" };

type ScanLogEntry = {
  id: string;
  time: string;
  type: "started" | "progress" | "finding" | "completed" | "skip_requested" | "skipped" | "cancelled";
  module?: string;
  progress?: number;
  objectsScanned?: number;
  findingTitle?: string;
  severity?: string;
};

type ElectronScanApi = {
  invoke: (channel: string, data?: unknown) => void;
  on: (channel: string, listener: (payload: ScanEventPayload) => void) => () => void;
};

const getElectronApi = () => {
  if (typeof window === "undefined") return undefined;
  return (window as Window & { electron?: ElectronScanApi }).electron;
};

const MODULE_DEFS = [
  { id: "baseline", name: "System Baseline", icon: "computer" },
  { id: "efi", name: "EFI Bootkit Analysis", icon: "terminal" },
  { id: "security", name: "Security Posture", icon: "security" },
  { id: "processes", name: "Process Memory", icon: "memory" },
  { id: "drivers", name: "BYOVD Blocklist", icon: "developer_board" },
  { id: "dma", name: "DMA PCIe Topology", icon: "settings_input_component" },
  { id: "vm", name: "VM Introspection", icon: "dns" },
  { id: "cleanup", name: "Anti-forensics", icon: "cleaning_services" },
  { id: "unturned", name: "Unturned File Verification", icon: "sports_esports" },
  { id: "filesystem", name: "Full File System Sweep", icon: "travel_explore" },
  { id: "browser", name: "Browser History Intelligence", icon: "language" },
  { id: "steam", name: "Steam Accounts", icon: "sports_esports" },
  { id: "report", name: "Report Generation", icon: "summarize" },
];

const MODE_ICONS: Record<string, string> = {
  quick: "bolt",
  standard: "radar",
  deep: "manage_search",
};

const MODULE_IDS_BY_MODE: Record<string, string[]> = {
  quick: ["baseline", "security", "processes", "drivers", "unturned", "steam", "report"],
  standard: ["baseline", "efi", "security", "processes", "drivers", "dma", "cleanup", "unturned", "browser", "steam", "report"],
  deep: MODULE_DEFS.map((item) => item.id),
};

function getModuleDefsForMode(mode: string) {
  const ids = MODULE_IDS_BY_MODE[mode] || MODULE_IDS_BY_MODE.standard;
  return MODULE_DEFS.filter((item) => ids.includes(item.id));
}

function createScanModules(mode: string): ScanModule[] {
  return getModuleDefsForMode(mode).map((item) => ({
    ...item,
    status: "pending" as const,
    progress: 0,
    findingsCount: 0,
  }));
}

export default function LiveScanScreen({ onScanComplete, onCancel, scanMode }: LiveScanScreenProps) {
  const { dict } = useI18n();
  const [selectedScanMode, setSelectedScanMode] = useState(scanMode || "standard");
  const [modules, setModules] = useState<ScanModule[]>(
    () => createScanModules(scanMode || "standard")
  );
  const [findings, setFindings] = useState<Finding[]>([]);
  const [overallProgress, setOverallProgress] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [objectsScanned, setObjectsScanned] = useState(0);
  const [currentPath, setCurrentPath] = useState(dict.scan.initializing);
  const [hasStarted, setHasStarted] = useState(false);
  const [skipPending, setSkipPending] = useState(false);
  const [scanLog, setScanLog] = useState<ScanLogEntry[]>([]);
  const onCompleteRef = useRef(onScanComplete);

  const selectedMode = dict.modes[selectedScanMode as keyof typeof dict.modes] || dict.modes.standard;
  const modeOptions = Object.entries(dict.modes).map(([id, item]) => ({
    id,
    ...item,
    icon: MODE_ICONS[id],
  }));
  const selectedModuleDefs = getModuleDefsForMode(selectedScanMode);

  const addScanLog = useCallback((entry: Omit<ScanLogEntry, "id" | "time">) => {
    setScanLog((previous) => [
      {
        ...entry,
        id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
      },
      ...previous,
    ].slice(0, 240));
  }, []);

  useEffect(() => {
    onCompleteRef.current = onScanComplete;
  }, [onScanComplete]);

  useEffect(() => {
    if (!hasStarted) return;
    const timer = setInterval(() => setElapsed((value) => value + 1), 1000);
    const paths = [
      "C:\\Program Files (x86)\\Steam\\steamapps\\common\\Unturned\\",
      "C:\\Program Files (x86)\\Steam\\steamapps\\common\\Unturned\\Unturned_Data\\Managed\\",
      "C:\\Program Files (x86)\\Steam\\steamapps\\common\\Unturned\\BattlEye\\",
      "C:\\Windows\\System32\\drivers\\",
      "C:\\Users\\Default\\Downloads\\",
      "C:\\Users\\Default\\AppData\\Local\\Temp\\",
      "C:\\Users\\Default\\AppData\\Local\\Google\\Chrome\\User Data\\Default\\History",
      "HKLM\\System\\CurrentControlSet\\Services\\",
      "\\Device\\PhysicalMemory\\",
      "D:\\SteamLibrary\\steamapps\\common\\Unturned\\",
    ];
    const pathTimer = setInterval(() => {
      const activeModule = modules.find((item) => item.status === "active");
      if (activeModule) {
        const base = paths[Math.floor(Math.random() * paths.length)];
        const hex = Math.random().toString(16).slice(2, 10).toUpperCase();
        setCurrentPath(`${base}${hex}.dll`);
      } else {
        setCurrentPath(dict.scan.waitingNext);
      }
    }, 80);

    return () => {
      clearInterval(timer);
      clearInterval(pathTimer);
    };
  }, [dict.scan.waitingNext, hasStarted, modules]);

  useEffect(() => {
    if (!hasStarted) return;

    let unlisten: (() => void) | null = null;
    let isCancelled = false;
    const electron = getElectronApi();

    if (!electron) {
      console.error("Electron IPC not found");
      return;
    }

    unlisten = electron.on("scan-event", (payload) => {
      if (isCancelled) return;

      switch (payload.event) {
        case "module_started": {
          const moduleName = payload.module;
          setSkipPending(false);
          addScanLog({ type: "started", module: moduleName });
          setModules((previous) => {
            const currentIdx = previous.findIndex((item) => item.name === moduleName);
            return previous.map((item, index) =>
              index === currentIdx ? { ...item, status: "active", progress: 0 }
                : index < currentIdx ? (item.status === "skipped" ? item : { ...item, status: "done", progress: 100 })
                  : item
            );
          });
          break;
        }
        case "progress": {
          const moduleName = payload.module;
          addScanLog({
            type: "progress",
            module: moduleName,
            progress: payload.progress,
            objectsScanned: payload.objects_scanned,
          });
          setModules((previous) => {
            const currentIdx = previous.findIndex((item) => item.name === moduleName);
            if (currentIdx !== -1) {
              const overall = ((currentIdx + (payload.progress / 100)) / previous.length) * 100;
              setOverallProgress(overall);
            }
            return previous.map((item) =>
              item.name === moduleName ? { ...item, progress: payload.progress } : item
            );
          });
          setObjectsScanned(payload.objects_scanned || 0);
          break;
        }
        case "finding": {
          const finding = payload.finding;
          addScanLog({
            type: "finding",
            module: finding.module,
            findingTitle: finding.title,
            severity: finding.severity,
          });
          setFindings((previous) => {
            if (previous.some((item) => item.id === finding.id)) return previous;
            return [...previous, finding];
          });
          setModules((previous) => previous.map((item) =>
            item.name === finding.module ? { ...item, findingsCount: item.findingsCount + 1 } : item
          ));
          break;
        }
        case "module_completed": {
          const moduleName = payload.module;
          setSkipPending(false);
          addScanLog({ type: "completed", module: moduleName });
          setModules((previous) => previous.map((item) =>
            item.name === moduleName ? { ...item, status: "done", progress: 100 } : item
          ));
          break;
        }
        case "module_skip_requested": {
          setSkipPending(true);
          addScanLog({ type: "skip_requested", module: payload.module });
          break;
        }
        case "module_skipped": {
          const moduleName = payload.module;
          setSkipPending(false);
          addScanLog({ type: "skipped", module: moduleName, objectsScanned: payload.objects_scanned });
          setModules((previous) => {
            const currentIdx = previous.findIndex((item) => item.name === moduleName);
            if (currentIdx !== -1) {
              setOverallProgress(((currentIdx + 1) / previous.length) * 100);
            }
            return previous.map((item) =>
              item.name === moduleName ? { ...item, status: "skipped", progress: 100 } : item
            );
          });
          if (payload.objects_scanned !== undefined) {
            setObjectsScanned(payload.objects_scanned);
          }
          break;
        }
        case "scan_completed": {
          setSkipPending(false);
          setModules((previous) => previous.map((item) => ({ ...item, status: "done", progress: 100 })));
          setOverallProgress(100);
          setTimeout(() => {
            onCompleteRef.current(payload.result);
          }, 600);
          break;
        }
        case "scan_cancelled":
          addScanLog({ type: "cancelled" });
          break;
      }
    });

    electron.invoke("start-scan", selectedScanMode);

    return () => {
      isCancelled = true;
      if (unlisten) unlisten();
    };
  }, [addScanLog, hasStarted, selectedScanMode]);

  const handleCancel = useCallback(() => {
    const electron = getElectronApi();
    if (electron && hasStarted) electron.invoke("cancel-scan");
    onCancel();
  }, [hasStarted, onCancel]);

  const formatTime = (seconds: number) =>
    `${Math.floor(seconds / 60).toString().padStart(2, "0")}:${(seconds % 60).toString().padStart(2, "0")}`;

  const activeModule = modules.find((item) => item.status === "active");

  const handleSelectScanMode = (mode: string) => {
    if (hasStarted) return;
    setSelectedScanMode(mode);
    setModules(createScanModules(mode));
    setOverallProgress(0);
    setObjectsScanned(0);
    setElapsed(0);
    setFindings([]);
    setScanLog([]);
  };

  const handleSkipModule = useCallback(() => {
    const electron = getElectronApi();
    if (!electron || !activeModule || skipPending) return;
    setSkipPending(true);
    electron.invoke("skip-scan-module", activeModule.name);
  }, [activeModule, skipPending]);

  const getLogText = (entry: ScanLogEntry) => {
    const moduleName = entry.module ? translateModule(entry.module, dict) : "";
    if (entry.type === "started") return `${dict.scan.started}: ${moduleName}`;
    if (entry.type === "completed") return `${dict.scan.completed}: ${moduleName}`;
    if (entry.type === "skip_requested") return `${dict.scan.skipRequested}: ${moduleName}`;
    if (entry.type === "skipped") return `${dict.scan.skipped}: ${moduleName}`;
    if (entry.type === "finding") return `${dict.scan.detectedFinding}: ${entry.findingTitle || moduleName}`;
    if (entry.type === "progress") return `${dict.scan.progressUpdate}: ${moduleName} ${Math.round(entry.progress || 0)}%`;
    return dict.common.cancel;
  };

  const getLogStatus = (entry: ScanLogEntry) => {
    if (entry.type === "finding") return translateSeverity(entry.severity || "info", dict);
    if (entry.type === "started") return dict.scan.started;
    if (entry.type === "completed") return dict.scan.completed;
    if (entry.type === "skip_requested") return dict.scan.skipRequested;
    if (entry.type === "skipped") return dict.scan.skipped;
    if (entry.type === "progress") return dict.scan.progressUpdate;
    return dict.common.cancel;
  };

  if (!hasStarted) {
    return (
      <div className="scan-ready-screen">
        <section className="scan-ready-hero fade-in">
          <div>
            <div className="eyebrow">
              <span className="material-symbols-outlined">radar</span>
              {dict.scan.readyBadge}
            </div>
            <h1>{dict.scan.readyTitle}</h1>
            <p>
              {dict.scan.readySubtitle}: <strong>{selectedMode.label}</strong>
            </p>
          </div>
          <div className="scan-mode-chip">
            <span className="material-symbols-outlined">schedule</span>
            {selectedMode.time}
          </div>
        </section>

        <section className="scan-profile-panel scan-ready-profile fade-in-delay-1">
          <div className="profile-header">
            <div>
              <h2>{dict.scan.profileTitle}</h2>
              <p>{dict.scan.profileHint}</p>
            </div>
          </div>
          <div className="scan-mode-grid">
            {modeOptions.map((item) => {
              const selected = selectedScanMode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectScanMode(item.id)}
                  className={`scan-mode-card ${selected ? "selected" : ""}`}
                  aria-pressed={selected}
                >
                  <span className="material-symbols-outlined">{item.icon}</span>
                  <strong>{item.label}</strong>
                  <em>{item.time}</em>
                  <span>{item.desc}</span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="scan-preflight-grid">
          <div className="glass-card scan-scope-card fade-in-delay-1">
            <div className="section-heading">
              <span className="material-symbols-outlined">checklist</span>
              <h2>{dict.scan.modulesInProfile}</h2>
            </div>
            <ul>
              {selectedModuleDefs.map((item) => (
                <li key={item.id}>
                  <span className="material-symbols-outlined">done</span>
                  {translateModule(item.name, dict)}
                </li>
              ))}
            </ul>
          </div>

          <div className="glass-card scan-local-card fade-in-delay-2">
            <span className="material-symbols-outlined">lock</span>
            <h2>{dict.scan.localNoteTitle}</h2>
            <p>{dict.scan.localNote}</p>
          </div>
        </section>

        <section className="scan-start-row fade-in-delay-3">
          <button className="btn btn-primary btn-lg" onClick={() => setHasStarted(true)}>
            <span className="material-symbols-outlined">play_arrow</span>
            {dict.scan.startTitle}
          </button>
          <button className="btn btn-secondary btn-lg" onClick={handleCancel}>
            {dict.common.cancel}
          </button>
        </section>
      </div>
    );
  }

  return (
    <div className="live-scan-screen">
      <div className="scan-header fade-in">
        <div>
          <h2>
            <span className="material-symbols-outlined">progress_activity</span>
            {dict.scan.scanningTitle}
          </h2>
          <p>{selectedMode.shortLabel} {dict.scan.scanningSubtitle}</p>
        </div>
        <div className="scan-header-actions">
          <button className="btn btn-secondary btn-sm" onClick={handleSkipModule} disabled={!activeModule || skipPending}>
            <span className="material-symbols-outlined">skip_next</span>
            {skipPending ? dict.scan.skipPending : dict.scan.skipCurrent}
          </button>
          <button className="btn btn-secondary btn-sm" onClick={handleCancel}>
            {dict.common.cancel}
          </button>
        </div>
      </div>

      <div className="scan-progress-block fade-in">
        <div className="progress-bar">
          <div className="progress-bar-fill" style={{ width: `${overallProgress}%` }} />
        </div>
        <div className="scan-progress-meta">
          <span>{Math.round(overallProgress)}%</span>
          <span>{objectsScanned.toLocaleString()} {dict.scan.objectsScanned}</span>
          <span>{formatTime(elapsed)}</span>
        </div>
      </div>

      <div className="live-scan-grid">
        <div className="glass-card live-module-card fade-in-delay-1">
          <h3>{dict.scan.moduleProgress}</h3>
          <div className="module-timeline">
            {modules.map((item) => {
              const isActive = item.status === "active";
              return (
                <div key={item.id} className={`module-row ${item.status}`}>
                  <span className="material-symbols-outlined">
                    {item.status === "done" ? "check_circle" : item.status === "skipped" ? "skip_next" : isActive ? "pending" : "radio_button_unchecked"}
                  </span>
                  <div>
                    <strong>{translateModule(item.name, dict)}</strong>
                    <div className="module-row-progress" aria-hidden={!isActive}>
                      <div className="progress-bar">
                        <div className="progress-bar-fill" style={{ width: `${item.progress}%` }} />
                      </div>
                    </div>
                  </div>
                  {item.findingsCount > 0 && <span className="badge high">{item.findingsCount}</span>}
                </div>
              );
            })}
          </div>
        </div>

        <div className="glass-card live-finding-card fade-in-delay-2">
          <h3>
            {dict.scan.liveFindings}
            {findings.length > 0 && <span>({findings.length})</span>}
          </h3>
          {findings.length === 0 ? (
            <div className="empty-findings">
              <span className="material-symbols-outlined">search</span>
              {dict.scan.noFindings}
            </div>
          ) : (
            <div className="finding-feed">
              {findings.map((finding) => (
                <div key={finding.id} className="finding-card fade-in" style={{ cursor: "default" }}>
                  <div className={`finding-card-icon ${finding.severity}`}>
                    <span className="material-symbols-outlined">
                      {finding.severity === "critical" ? "error" : finding.severity === "high" ? "warning" : "info"}
                    </span>
                  </div>
                  <div className="finding-card-body">
                    <div className="finding-card-title">{finding.title}</div>
                    <div className="finding-card-meta">
                      {translateModule(finding.module, dict)} - {dict.common.score}: {finding.score}
                    </div>
                  </div>
                  <span className={`badge ${finding.severity}`}>{translateSeverity(finding.severity, dict)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="glass-card scan-log-card fade-in">
        <div className="scan-log-header">
          <h3>{dict.scan.scanLog}</h3>
          <span>{scanLog.length}</span>
        </div>
        {scanLog.length === 0 ? (
          <div className="scan-log-empty">{dict.scan.noScanLog}</div>
        ) : (
          <div className="scan-log-list">
            {scanLog.map((entry) => (
              <div key={entry.id} className={`scan-log-entry ${entry.type}`}>
                <span className="scan-log-time">{entry.time}</span>
                <span className="scan-log-status">
                  {getLogStatus(entry)}
                </span>
                <span className="scan-log-text">{getLogText(entry)}</span>
                {entry.objectsScanned !== undefined && (
                  <span className="scan-log-objects">{entry.objectsScanned.toLocaleString()}</span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {activeModule && (
        <div className="glass-card scan-current-path fade-in">
          <span className="material-symbols-outlined">radar</span>
          <div>
            <div>
              {dict.scan.analyzing}: <strong>{translateModule(activeModule.name, dict)}</strong>
            </div>
            <code className="mono">{currentPath}</code>
          </div>
        </div>
      )}
    </div>
  );
}

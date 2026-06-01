"use client";

import { useEffect, useState } from "react";

interface ActivityItem {
  id: string;
  type: "file" | "browser" | "system";
  title: string;
  path: string;
  timestamp: string;
  suspicious: boolean;
  category: "Downloads" | "Temp" | "Payment Sites" | "Recent Files";
}

type ActivityTarget = "recent" | "downloads" | "temp" | "digiseller" | "oplatainfo";
type ElectronApi = {
  invokeAsync?: (channel: string, ...args: unknown[]) => Promise<unknown>;
};
type OpenTargetResult = {
  success?: boolean;
  error?: string;
};

const ACTIVITY_ACTIONS: { target: ActivityTarget; label: string; icon: string }[] = [
  { target: "recent", label: "Recent Files", icon: "history" },
  { target: "downloads", label: "Downloads", icon: "download" },
  { target: "temp", label: "Temp Files", icon: "folder_zip" },
  { target: "digiseller", label: "Digiseller", icon: "open_in_new" },
  { target: "oplatainfo", label: "Oplata.info", icon: "open_in_new" },
];

const WEB_ACTION_URLS: Partial<Record<ActivityTarget, string>> = {
  digiseller: "https://digiseller.market/",
  oplatainfo: "https://oplata.info/",
};

const getElectronApi = () => {
  if (typeof window === "undefined") return undefined;
  return (window as Window & { electron?: ElectronApi }).electron;
};

export default function ActivityScreen() {
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [openingTarget, setOpeningTarget] = useState<ActivityTarget | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    async function loadActivity() {
      try {
        const electron = getElectronApi();
        if (electron && electron.invokeAsync) {
          const data = await electron.invokeAsync("get-recent-activity");
          if (Array.isArray(data)) {
            setActivities(data as ActivityItem[]);
            setLoading(false);
            return;
          }
        }
        
        // Fallback for Web Browser testing
        setTimeout(() => {
          setActivities([
            { id: "1", type: "browser", title: "Oplata.info - Purchase History", path: "https://oplata.info/delivery/...", timestamp: new Date(Date.now() - 1000 * 60 * 30).toISOString(), suspicious: true, category: "Payment Sites" },
            { id: "2", type: "file", title: "svchost_injector.exe", path: "C:\\Users\\Default\\Downloads\\svchost_injector.exe", timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(), suspicious: true, category: "Downloads" },
            { id: "3", type: "file", title: "~DF2A4C.tmp", path: "C:\\Users\\Default\\AppData\\Local\\Temp\\~DF2A4C.tmp", timestamp: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(), suspicious: false, category: "Temp" },
            { id: "4", type: "browser", title: "Digiseller - Merchant Page", path: "https://digiseller.market/...", timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(), suspicious: true, category: "Payment Sites" },
            { id: "5", type: "file", title: "Report_2026.pdf", path: "C:\\Users\\Default\\Documents\\Report_2026.pdf", timestamp: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(), suspicious: false, category: "Recent Files" },
          ]);
          setLoading(false);
        }, 1200);

      } catch (err) {
        console.error("Failed to load recent activity", err);
        setLoading(false);
      }
    }
    loadActivity();
  }, []);

  const formatDate = (isoString: string) => {
    const d = new Date(isoString);
    const today = new Date();
    const isToday = d.getDate() === today.getDate() && d.getMonth() === today.getMonth() && d.getFullYear() === today.getFullYear();
    if (isToday) return `Today, ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    return d.toLocaleDateString() + " " + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const getIcon = (type: string, category: string) => {
    if (category === "Payment Sites") return "shopping_cart";
    if (type === "browser") return "language";
    if (category === "Downloads") return "download";
    if (category === "Temp") return "folder_zip";
    return "description";
  };

  const openActivityTarget = async (target: ActivityTarget) => {
    setActionError(null);
    setOpeningTarget(target);

    try {
      const electron = getElectronApi();
      if (electron && electron.invokeAsync) {
        const result = await electron.invokeAsync("open-activity-target", target) as OpenTargetResult | undefined;
        if (!result?.success) {
          throw new Error(result?.error || "Failed to open target.");
        }
        return;
      }

      const webUrl = WEB_ACTION_URLS[target];
      if (webUrl) {
        window.open(webUrl, "_blank", "noopener,noreferrer");
        return;
      }

      throw new Error("Folder buttons are available in the desktop app.");
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to open target.");
    } finally {
      setOpeningTarget(null);
    }
  };

  return (
    <div style={{ maxWidth: 960, margin: "0 auto" }}>
      <div className="fade-in" style={{ marginBottom: 28, display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 20 }}>
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 6 }}>
            <span className="material-symbols-outlined" style={{ fontSize: 22, verticalAlign: "middle", marginRight: 8, color: "var(--accent)" }}>history</span>
            Recent Activity & Downloads
          </h2>
          <p style={{ fontSize: 13, color: "var(--text-muted)" }}>Analyzing temporary files, recent downloads, and browser history for cheat purchasing portals.</p>
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end", flexWrap: "wrap", gap: 8, maxWidth: 520 }}>
          {ACTIVITY_ACTIONS.map(action => {
            const isOpening = openingTarget === action.target;
            return (
              <button
                key={action.target}
                className="btn btn-secondary btn-sm"
                onClick={() => openActivityTarget(action.target)}
                disabled={openingTarget !== null}
                style={{
                  minWidth: 118,
                  padding: "8px 12px",
                  opacity: openingTarget && !isOpening ? 0.55 : 1,
                  cursor: openingTarget ? "wait" : "pointer",
                }}
              >
                <span className="material-symbols-outlined" style={{ fontSize: 16 }}>
                  {isOpening ? "progress_activity" : action.icon}
                </span>
                {action.label}
              </button>
            );
          })}
        </div>
      </div>

      {actionError && (
        <div role="alert" className="fade-in" style={{
          marginBottom: 16,
          padding: "10px 14px",
          borderRadius: "var(--radius)",
          border: "1px solid rgba(239, 68, 68, 0.25)",
          background: "rgba(239, 68, 68, 0.08)",
          color: "var(--critical)",
          fontSize: 12,
        }}>
          {actionError}
        </div>
      )}

      {loading ? (
        <div className="glass-card fade-in-delay-1" style={{ padding: 60, textAlign: "center" }}>
          <span className="material-symbols-outlined" style={{ fontSize: 40, color: "var(--text-dim)", animation: "spin 2s linear infinite", marginBottom: 16 }}>manage_search</span>
          <div style={{ fontSize: 15, color: "var(--text-secondary)" }}>Deep scanning user activity...</div>
          <div style={{ fontSize: 12, color: "var(--text-dim)", marginTop: 8 }}>Reading %TEMP%, Downloads, and SQLite History DBs</div>
        </div>
      ) : activities.length === 0 ? (
        <div className="glass-card fade-in-delay-1" style={{ padding: 60, textAlign: "center", color: "var(--text-dim)" }}>
          <span className="material-symbols-outlined" style={{ fontSize: 48, marginBottom: 16, opacity: 0.5 }}>history_toggle_off</span>
          <div>No recent activity or payment sites found.</div>
        </div>
      ) : (
        <div className="fade-in-delay-1" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {activities.map(act => (
            <div key={act.id} className="glass-card" style={{ 
              padding: "16px 20px", 
              display: "flex", 
              alignItems: "center", 
              gap: 16,
              borderLeft: act.suspicious ? "3px solid var(--critical)" : "3px solid var(--accent)",
              background: act.suspicious ? "linear-gradient(90deg, rgba(239, 68, 68, 0.05), transparent)" : "var(--bg-secondary)"
            }}>
              <div style={{ 
                width: 40, height: 40, borderRadius: "50%", 
                background: act.suspicious ? "rgba(239,68,68,0.1)" : "rgba(59,130,246,0.1)",
                color: act.suspicious ? "var(--critical)" : "var(--accent)",
                display: "flex", alignItems: "center", justifyContent: "center"
              }}>
                <span className="material-symbols-outlined" style={{ fontSize: 20 }}>{getIcon(act.type, act.category)}</span>
              </div>
              
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 4 }}>
                  <div style={{ fontSize: 15, fontWeight: 600, color: act.suspicious ? "var(--critical)" : "var(--text-primary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {act.title}
                  </div>
                  <span className={`badge ${act.suspicious ? 'critical' : 'info'}`} style={{ fontSize: 10 }}>{act.category}</span>
                </div>
                <div className="mono" style={{ fontSize: 11, color: "var(--text-muted)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                  {act.path}
                </div>
              </div>

              <div style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                <div style={{ fontSize: 12, color: "var(--text-secondary)", fontWeight: 500 }}>
                  {formatDate(act.timestamp)}
                </div>
                {act.suspicious && (
                  <div style={{ fontSize: 11, color: "var(--critical)", marginTop: 4, display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 4 }}>
                    <span className="material-symbols-outlined" style={{ fontSize: 12 }}>warning</span>
                    Flagged
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

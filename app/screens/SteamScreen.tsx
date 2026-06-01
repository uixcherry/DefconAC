"use client";

import { useEffect, useState } from "react";

interface SteamAccount {
  id: string;
  personaName: string;
  avatar: string;
  vacBanned: boolean;
  gameBans: number;
  lastLogin: string;
}

type ElectronApi = {
  invokeAsync?: (channel: "get-steam-accounts") => Promise<SteamAccount[]>;
};

const getElectronApi = () => {
  if (typeof window === "undefined") return undefined;
  return (window as Window & { electron?: ElectronApi }).electron;
};

export default function SteamScreen() {
  const [accounts, setAccounts] = useState<SteamAccount[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadAccounts() {
      try {
        const electron = getElectronApi();
        if (electron && electron.invokeAsync) {
          const data = await electron.invokeAsync("get-steam-accounts");
          if (data && data.length > 0) {
            setAccounts(data);
            setLoading(false);
            return;
          }
        }
        
        // Fallback for Web Browser testing or if Electron fails
        setTimeout(() => {
          setAccounts([
            {
              id: "76561198123456789",
              personaName: "PlayerOne",
              avatar: "https://avatars.cloudflare.steamstatic.com/fef49e7fa7e1997310d705b2a6158ff8dc1cdfeb_full.jpg",
              vacBanned: false,
              gameBans: 0,
              lastLogin: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
            },
            {
              id: "76561198000000000",
              personaName: "xX_Sniper_Xx",
              avatar: "https://avatars.cloudflare.steamstatic.com/0000000000000000000000000000000000000000_full.jpg",
              vacBanned: true,
              gameBans: 1,
              lastLogin: new Date(Date.now() - 1000 * 60 * 60 * 24 * 45).toISOString(),
            },
          ]);
          setLoading(false);
        }, 1000);

      } catch (err) {
        console.error("Failed to load steam accounts", err);
        setLoading(false);
      }
    }
    loadAccounts();
  }, []);

  const formatDate = (isoString: string) => {
    const d = new Date(isoString);
    return d.toLocaleDateString() + " " + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div style={{ maxWidth: 960, margin: "0 auto" }}>
      <div className="fade-in" style={{ marginBottom: 28 }}>
        <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 6 }}>
          <span className="material-symbols-outlined" style={{ fontSize: 22, verticalAlign: "middle", marginRight: 8, color: "var(--accent)" }}>sports_esports</span>
          Steam Accounts
        </h2>
        <p style={{ fontSize: 13, color: "var(--text-muted)" }}>Local accounts detected in loginusers.vdf</p>
      </div>

      {loading ? (
        <div className="glass-card fade-in-delay-1" style={{ padding: 40, textAlign: "center" }}>
          <span className="material-symbols-outlined" style={{ fontSize: 32, color: "var(--text-dim)", animation: "spin 2s linear infinite", marginBottom: 12 }}>progress_activity</span>
          <div style={{ fontSize: 14, color: "var(--text-secondary)" }}>Scanning local Steam configuration...</div>
        </div>
      ) : accounts.length === 0 ? (
        <div className="glass-card fade-in-delay-1" style={{ padding: 40, textAlign: "center", color: "var(--text-dim)" }}>
          <span className="material-symbols-outlined" style={{ fontSize: 48, marginBottom: 16, opacity: 0.5 }}>desktop_access_disabled</span>
          <div>No Steam accounts found on this system.</div>
        </div>
      ) : (
        <div className="fade-in-delay-1" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 20 }}>
          {accounts.map(acc => (
            <div key={acc.id} className="glass-card" style={{ 
              padding: 20, 
              display: "flex", 
              flexDirection: "column",
              border: acc.vacBanned ? "1px solid rgba(239, 68, 68, 0.4)" : "1px solid var(--border)",
              background: acc.vacBanned ? "linear-gradient(to bottom, rgba(239, 68, 68, 0.05), transparent)" : "var(--bg-secondary)"
            }}>
              <div style={{ display: "flex", alignItems: "flex-start", gap: 16, marginBottom: 20 }}>
                <img 
                  src={acc.avatar} 
                  alt={acc.personaName} 
                  style={{ width: 56, height: 56, borderRadius: "var(--radius)", border: acc.vacBanned ? "2px solid var(--critical)" : "2px solid var(--border-light)", objectFit: "cover" }} 
                  onError={(e) => { (e.target as HTMLImageElement).src = "https://avatars.cloudflare.steamstatic.com/fef49e7fa7e1997310d705b2a6158ff8dc1cdfeb_full.jpg"; }}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 16, fontWeight: 700, color: "var(--text-primary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {acc.personaName}
                  </div>
                  <div className="mono" style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>
                    {acc.id}
                  </div>
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: "auto" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 13 }}>
                  <span style={{ color: "var(--text-muted)" }}>Last Login</span>
                  <span style={{ color: "var(--text-secondary)", fontWeight: 500 }}>{formatDate(acc.lastLogin)}</span>
                </div>
                
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 13 }}>
                  <span style={{ color: "var(--text-muted)" }}>Status</span>
                  {acc.vacBanned ? (
                    <span className="badge critical" style={{ display: "flex", alignItems: "center", gap: 4 }}>
                      <span className="material-symbols-outlined" style={{ fontSize: 12 }}>gavel</span>
                      VAC Banned ({acc.gameBans} Game Bans)
                    </span>
                  ) : (
                    <span className="badge clean" style={{ display: "flex", alignItems: "center", gap: 4 }}>
                      <span className="material-symbols-outlined" style={{ fontSize: 12 }}>verified_user</span>
                      Clean Record
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

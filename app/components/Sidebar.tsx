"use client";

import { useI18n } from "../i18n";

interface SidebarProps {
  activeScreen: string;
  onNavigate: (screen: string) => void;
  scanComplete: boolean;
}

const navItems = [
  { id: "welcome", icon: "home" },
  { id: "scan", icon: "radar" },
  { id: "dashboard", icon: "dashboard" },
  { id: "report", icon: "assignment" },
  { id: "steam", icon: "sports_esports" },
  { id: "activity", icon: "history" },
  { id: "devices", icon: "device_hub" },
  { id: "export", icon: "download" },
] as const;

export default function Sidebar({ activeScreen, onNavigate, scanComplete }: SidebarProps) {
  const { dict } = useI18n();

  return (
    <nav className="sidebar">
      {navItems.map((item) => {
        const disabled = !scanComplete && ["dashboard", "report", "steam", "activity", "devices", "export"].includes(item.id);
        return (
          <button
            key={item.id}
            className={`nav-btn ${activeScreen === item.id ? "active" : ""}`}
            onClick={() => !disabled && onNavigate(item.id)}
            title={dict.nav[item.id]}
            style={disabled ? { opacity: 0.3, cursor: "not-allowed" } : {}}
          >
            <span className="material-symbols-outlined">{item.icon}</span>
          </button>
        );
      })}
      <div className="nav-spacer" />
      <button className="nav-btn" title={dict.nav.settings} onClick={() => onNavigate("settings")}>
        <span className="material-symbols-outlined">settings</span>
      </button>
    </nav>
  );
}

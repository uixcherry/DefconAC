"use client";

import { translateModule, translateRiskStatus, useI18n } from "../i18n";

interface DashboardScreenProps {
  scanResults: {
    overallScore: number;
    status: string;
    findings: Array<{ severity: string; module?: string }>;
  };
  onNavigate: (screen: string) => void;
}

function RiskGauge({ score, status }: { score: number; status: string }) {
  const radius = 90;
  const circumference = Math.PI * radius;
  const progress = (score / 100) * circumference;
  const color = score >= 76 ? "var(--critical)" : score >= 51 ? "var(--high)" : score >= 26 ? "var(--medium)" : "var(--clean)";

  return (
    <div className="risk-gauge">
      <svg viewBox="0 0 200 120" style={{ overflow: "visible" }}>
        <path d="M 10 100 A 90 90 0 0 1 190 100" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="12" strokeLinecap="round" />
        <path d="M 10 100 A 90 90 0 0 1 190 100" fill="none" stroke={color} strokeWidth="12" strokeLinecap="round"
          strokeDasharray={`${progress} ${circumference}`}
          style={{ filter: `drop-shadow(0 0 12px ${color})`, transition: "stroke-dasharray 1.5s ease" }} />
      </svg>
      <div className="risk-gauge-score">
        <div className="risk-gauge-number">{score}</div>
        <div className="risk-gauge-label" style={{ color }}>{status}</div>
      </div>
    </div>
  );
}

export default function DashboardScreen({ scanResults, onNavigate }: DashboardScreenProps) {
  const { dict } = useI18n();
  const { overallScore, status, findings } = scanResults;
  const counts = {
    critical: findings.filter((finding) => finding.severity === "critical").length,
    high: findings.filter((finding) => finding.severity === "high").length,
    medium: findings.filter((finding) => finding.severity === "medium").length,
    low: findings.filter((finding) => finding.severity === "low").length,
  };

  const getModuleCount = (moduleName: string) => findings.filter((finding) => finding.module === moduleName).length;
  const getModuleColor = (value: number) => value === 0 ? "var(--clean)" : value > 1 ? "var(--high)" : "var(--medium)";
  const modules = [
    { icon: "sports_esports", name: "Unturned File Verification" },
    { icon: "memory", name: "Process Memory" },
    { icon: "developer_board", name: "BYOVD Blocklist" },
    { icon: "settings_input_component", name: "DMA PCIe Topology" },
    { icon: "terminal", name: "EFI Bootkit Analysis" },
    { icon: "travel_explore", name: "Browser History Intelligence" },
    { icon: "security", name: "Security Posture" },
    { icon: "cleaning_services", name: "Anti-forensics" },
  ].map((item) => {
    const value = getModuleCount(item.name);
    return { ...item, label: translateModule(item.name, dict), value, color: getModuleColor(value) };
  });

  return (
    <div style={{ maxWidth: 960, margin: "0 auto" }}>
      <div style={{ display: "flex", gap: 28, marginBottom: 28, alignItems: "flex-start" }}>
        <div className="glass-card fade-in" style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "40px 48px", minWidth: 320 }}>
          <RiskGauge score={overallScore} status={translateRiskStatus(status, dict)} />
          <div style={{ display: "flex", gap: 16, marginTop: 40 }}>
            {Object.entries(counts).map(([severity, count]) => (
              <div key={severity} className="risk-badge-glass">
                <div className={`risk-dot ${severity}`}></div>
                <div style={{ fontSize: 24, fontWeight: 800, color: "var(--text-primary)", marginBottom: 4, lineHeight: 1 }}>{count}</div>
                <div style={{ fontSize: 10, color: "var(--text-secondary)", fontWeight: 700, letterSpacing: 0, textTransform: "uppercase" }}>
                  {dict.severity[severity as keyof typeof dict.severity]}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 12 }}>
          <div className="glass-card fade-in-delay-1" style={{ display: "flex", alignItems: "center", gap: 16, padding: 18 }}>
            <span className="material-symbols-outlined" style={{ fontSize: 28, color: "var(--accent)" }}>assignment</span>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 12, color: "var(--text-muted)" }}>{dict.dashboard.totalFindings}</div>
              <div style={{ fontSize: 24, fontWeight: 700 }}>{findings.length}</div>
            </div>
            <button className="btn btn-secondary btn-sm" onClick={() => onNavigate("report")}>{dict.dashboard.viewAll}</button>
          </div>

          <div className="glass-card fade-in-delay-2" style={{ display: "flex", alignItems: "center", gap: 16, padding: 18 }}>
            <span className="material-symbols-outlined" style={{ fontSize: 28, color: "var(--cyan)" }}>device_hub</span>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 12, color: "var(--text-muted)" }}>{dict.dashboard.devicesScanned}</div>
              <div style={{ fontSize: 24, fontWeight: 700 }}>24</div>
            </div>
            <button className="btn btn-secondary btn-sm" onClick={() => onNavigate("devices")}>{dict.dashboard.viewMap}</button>
          </div>

          <div style={{ display: "flex", gap: 16, marginTop: "auto" }}>
            <button className="btn btn-secondary fade-in-delay-3" style={{ flex: 1 }} onClick={() => onNavigate("export")}>
              <span className="material-symbols-outlined" style={{ fontSize: 18 }}>download</span>
              {dict.dashboard.exportReport}
            </button>
            <button className="btn btn-primary fade-in-delay-3" onClick={() => onNavigate("welcome")}>
              <span className="material-symbols-outlined" style={{ fontSize: 18 }}>refresh</span>
              {dict.common.newScan}
            </button>
          </div>
        </div>
      </div>

      <h3 className="fade-in-delay-2" style={{ fontSize: 15, fontWeight: 700, color: "var(--text-primary)", marginBottom: 16 }}>
        {dict.dashboard.moduleOverview}
      </h3>
      <div className="fade-in-delay-3" style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16 }}>
        {modules.map((moduleItem) => (
          <div key={moduleItem.name} className="module-card" onClick={() => onNavigate("report")}>
            <div className="module-card-icon" style={{ background: moduleItem.value > 0 ? undefined : "var(--clean-glow)", color: moduleItem.value > 0 ? undefined : "var(--clean)" }}>
              <span className="material-symbols-outlined">{moduleItem.icon}</span>
            </div>
            <div className="module-card-title">{moduleItem.label}</div>
            <div className="module-card-value" style={{ color: moduleItem.color }}>{moduleItem.value}</div>
            <div className="module-card-subtitle">{moduleItem.value === 0 ? dict.common.clean : dict.common.findings}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

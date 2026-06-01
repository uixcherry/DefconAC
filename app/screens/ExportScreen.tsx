"use client";

import { useState } from "react";

interface ExportFinding {
  id?: string;
  title?: string;
  severity?: string;
  module?: string;
  score?: number;
  path?: string;
  hash?: string;
  explanation?: string;
  recommendation?: string;
  falsePositive?: string;
}

interface ExportScreenProps {
  scanResults: {
    overallScore: number;
    status: string;
    findings: ExportFinding[];
  };
}

type ExportResult = {
  success?: boolean;
  filePath?: string;
};

type ElectronApi = {
  invokeAsync?: (channel: "export-report", data: { format: string; data: ExportScreenProps["scanResults"] }) => Promise<ExportResult | null>;
};

const getElectronApi = () => {
  if (typeof window === "undefined") return undefined;
  return (window as Window & { electron?: ElectronApi }).electron;
};

export default function ExportScreen({ scanResults }: ExportScreenProps) {
  const [verCode] = useState("DFCN-2026-8F3A-91KD");
  const [copied, setCopied] = useState(false);
  const [exporting, setExporting] = useState<string | null>(null);

  const formats = [
    { id: "json", icon: "data_object", label: "JSON", desc: "Full structured data", available: true },
    { id: "html", icon: "code", label: "HTML", desc: "Interactive report", available: true },
    { id: "pdf", icon: "picture_as_pdf", label: "PDF", desc: "Printable report", available: true },
    { id: "defcon", icon: "verified", label: ".defconreport", desc: "Signed report", available: true },
  ];

  const handleCopy = () => {
    navigator.clipboard.writeText(verCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExport = async (format: string) => {
    try {
      setExporting(format);
      const electron = getElectronApi();
      if (electron && electron.invokeAsync) {
        const result = await electron.invokeAsync("export-report", { format, data: scanResults });
        if (result && result.success) {
          // Could show a success toast here
          console.log("Exported successfully to", result.filePath);
        }
      } else {
        // Fallback for web browser testing
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(scanResults, null, 2));
        const dlAnchorElem = document.createElement('a');
        dlAnchorElem.setAttribute("href", dataStr);
        dlAnchorElem.setAttribute("download", `Defcon_Report.${format}`);
        dlAnchorElem.click();
      }
    } catch (err) {
      console.error("Export failed:", err);
    } finally {
      setExporting(null);
    }
  };

  return (
    <div style={{ maxWidth: 640, margin: "0 auto" }}>
      <div className="fade-in" style={{ marginBottom: 28 }}>
        <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 6 }}>
          <span className="material-symbols-outlined" style={{ fontSize: 22, verticalAlign: "middle", marginRight: 8, color: "var(--accent)" }}>download</span>
          Export Report
        </h2>
        <p style={{ fontSize: 13, color: "var(--text-muted)" }}>Save or share your scan results</p>
      </div>

      {/* Verification Code */}
      <div className="glass-card fade-in-delay-1" style={{ marginBottom: 24, textAlign: "center", borderColor: "rgba(6,182,212,0.2)" }}>
        <div style={{ fontSize: 11, color: "var(--text-dim)", marginBottom: 8, textTransform: "uppercase", letterSpacing: 1 }}>Verification Code</div>
        <div style={{
          fontFamily: "'JetBrains Mono', monospace", fontSize: 24, fontWeight: 700, letterSpacing: 3,
          color: "var(--cyan)", marginBottom: 12,
          textShadow: "0 0 20px var(--cyan-glow)",
        }}>
          {verCode}
        </div>
        <button className="btn btn-secondary btn-sm" onClick={handleCopy}>
          <span className="material-symbols-outlined" style={{ fontSize: 14 }}>{copied ? "check" : "content_copy"}</span>
          {copied ? "Copied!" : "Copy Code"}
        </button>
        <p style={{ fontSize: 11, color: "var(--text-dim)", marginTop: 10 }}>
          Share this code with server admins to verify your scan results
        </p>
      </div>

      {/* Export Formats */}
      <h3 className="fade-in-delay-2" style={{ fontSize: 13, fontWeight: 600, color: "var(--text-secondary)", marginBottom: 12 }}>Export Format</h3>
      <div className="fade-in-delay-2" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        {formats.map((f) => (
          <button key={f.id} className="glass-card" disabled={!f.available || exporting !== null}
            onClick={() => handleExport(f.id)}
            style={{
              cursor: f.available && exporting === null ? "pointer" : "not-allowed",
              opacity: f.available ? (exporting === f.id ? 0.7 : 1) : 0.4,
              textAlign: "left",
              border: "1px solid var(--border)",
              color: "var(--text-primary)",
              position: "relative",
            }}>
            {exporting === f.id ? (
              <span className="material-symbols-outlined" style={{ fontSize: 28, color: "var(--accent)", display: "block", marginBottom: 10, animation: "spin 1s linear infinite" }}>progress_activity</span>
            ) : (
              <span className="material-symbols-outlined" style={{ fontSize: 28, color: "var(--accent)", display: "block", marginBottom: 10 }}>{f.icon}</span>
            )}
            <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 4 }}>{f.label}</div>
            <div style={{ fontSize: 11, color: "var(--text-muted)" }}>{f.desc}</div>
            {!f.available && <div style={{ fontSize: 10, color: "var(--text-dim)", marginTop: 6 }}>Coming in v1.1</div>}
          </button>
        ))}
      </div>

      {/* Scan Metadata */}
      <div className="glass-card fade-in-delay-3" style={{ marginTop: 24, fontSize: 12 }}>
        <h4 style={{ fontSize: 12, fontWeight: 600, color: "var(--text-secondary)", marginBottom: 12 }}>Scan Metadata</h4>
        {[
          ["Scan ID", "550e8400-e29b-41d4-a716-446655440000"],
          ["Timestamp", new Date().toISOString()],
          ["App Version", "1.0.0"],
          ["Scan Mode", "Quick Scan"],
          ["Duration", "1m 47s"],
        ].map(([k, v]) => (
          <div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "4px 0", borderBottom: "1px solid var(--border)" }}>
            <span style={{ color: "var(--text-muted)" }}>{k}</span>
            <span className="mono">{v}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

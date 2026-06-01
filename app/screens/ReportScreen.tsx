"use client";

import { useState } from "react";

interface Finding {
  id: string;
  title: string;
  severity: string;
  module: string;
  score: number;
  path?: string;
  hash?: string;
  explanation?: string;
  recommendation?: string;
  falsePositive?: string;
}

interface ReportScreenProps {
  scanResults: {
    overallScore: number;
    status: string;
    findings: Finding[];
  };
}

const MOCK_DETAILS: Record<string, Partial<Finding>> = {
  f1: { path: "C:\\Users\\User\\AppData\\Local\\Temp\\svc_helper.exe", hash: "a1b2c3d4e5f6...", explanation: "An unsigned executable is running from the temporary directory. This is a common pattern for cheat loaders and injectors that download payloads to temp before execution.", recommendation: "Investigate the process origin and terminate if suspicious.", falsePositive: "Medium — some legitimate installers use temp directory" },
  f2: { path: "C:\\Windows\\System32\\drivers\\abc123.sys", hash: "f7e8d9c0b1a2...", explanation: "A kernel-mode driver is loaded without a trusted digital signature. Unsigned kernel drivers can be used to bypass security protections, disable anti-cheat, or provide privileged access.", recommendation: "Identify the driver origin. If unknown, consider removal and enable Memory Integrity (HVCI).", falsePositive: "Low — legitimate drivers are almost always signed" },
  f3: { path: "HKLM\\SOFTWARE\\Microsoft\\Windows Defender", explanation: "Windows Defender real-time protection is disabled. This removes a critical security layer and may indicate an attempt to prevent detection of malicious software.", recommendation: "Re-enable Windows Defender unless another AV is active.", falsePositive: "Medium — may be disabled by third-party antivirus" },
  f4: { explanation: "Kernel DMA Protection is disabled or unavailable. External PCIe/Thunderbolt devices could potentially perform direct memory access to read or modify system memory, enabling hardware-based cheats.", recommendation: "Enable IOMMU/VT-d in BIOS, enable Secure Boot, update BIOS firmware, enable VBS/HVCI.", falsePositive: "Low — most modern systems should have this enabled" },
  f5: { explanation: "Windows Security event logs were recently cleared (Event ID 1102). This is a common anti-forensic technique to hide evidence of suspicious activity.", recommendation: "Investigate why logs were cleared. Check for other cleanup indicators.", falsePositive: "Medium — admins sometimes clear logs for maintenance" },
  f6: { explanation: "Hypervisor-Protected Code Integrity (HVCI) is not enabled. Without HVCI, the system is more vulnerable to kernel-mode exploits and unsigned driver loading.", recommendation: "Enable Memory Integrity in Windows Security → Device Security → Core Isolation.", falsePositive: "Low — should be enabled on supported hardware" },
  f7: { explanation: "A PCI Express device was detected with an unrecognized vendor/device ID. While it could be legitimate hardware, unknown PCIe devices can indicate FPGA-based DMA attack hardware.", recommendation: "Identify the device using its vendor/device ID. If unknown, investigate physically.", falsePositive: "Medium — could be legitimate specialized hardware" },
  f8: { path: "C:\\Users\\User\\AppData\\Roaming\\svchost.exe", explanation: "A process named 'svchost.exe' is running from a non-standard location. The legitimate svchost.exe only runs from C:\\Windows\\System32\\. This is a common name-masquerading technique.", recommendation: "Terminate the process immediately and investigate the file.", falsePositive: "Low — svchost.exe should never run from user directories" },
};

export default function ReportScreen({ scanResults }: ReportScreenProps) {
  const [severityFilter, setSeverityFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFinding, setSelectedFinding] = useState<Finding | null>(null);

  const { overallScore, status, findings } = scanResults;

  const filtered = findings.filter((f) => {
    if (severityFilter !== "all" && f.severity !== severityFilter) return false;
    if (searchQuery && !f.title.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  }).sort((a, b) => b.score - a.score);

  const severities = ["all", "critical", "high", "medium", "low"];

  return (
    <div style={{ maxWidth: 900, margin: "0 auto" }}>
      {/* Header */}
      <div className="fade-in" style={{ display: "flex", alignItems: "center", gap: 20, marginBottom: 24 }}>
        <div style={{
          width: 56, height: 56, borderRadius: "var(--radius)",
          background: overallScore >= 76 ? "var(--critical-bg)" : overallScore >= 51 ? "var(--high-bg)" : "var(--medium-bg)",
          display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          <span style={{ fontSize: 24, fontWeight: 800, color: overallScore >= 76 ? "var(--critical)" : overallScore >= 51 ? "var(--high)" : "var(--medium)" }}>
            {overallScore}
          </span>
        </div>
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 700 }}>Scan Report</h2>
          <p style={{ fontSize: 13, color: "var(--text-muted)" }}>
            Status: <span style={{ color: overallScore >= 76 ? "var(--critical)" : "var(--high)", fontWeight: 600 }}>{status}</span>
            {" • "}{findings.length} findings
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="fade-in-delay-1" style={{ display: "flex", gap: 12, marginBottom: 20, alignItems: "center" }}>
        <div style={{ display: "flex", gap: 4 }}>
          {severities.map((s) => (
            <button key={s} onClick={() => setSeverityFilter(s)}
              className={`btn btn-sm ${severityFilter === s ? "" : ""}`}
              style={{
                background: severityFilter === s ? "var(--accent-glow)" : "rgba(255,255,255,0.04)",
                border: severityFilter === s ? "1px solid var(--accent)" : "1px solid var(--border)",
                color: severityFilter === s ? "var(--accent-light)" : "var(--text-muted)",
                textTransform: "capitalize", fontSize: 11, padding: "5px 12px",
              }}>
              {s}
            </button>
          ))}
        </div>
        <div style={{ flex: 1 }} />
        <div style={{ position: "relative" }}>
          <span className="material-symbols-outlined" style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", fontSize: 16, color: "var(--text-dim)" }}>search</span>
          <input
            type="text" placeholder="Search findings..." value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "var(--radius-sm)",
              padding: "7px 12px 7px 32px", color: "var(--text-primary)", fontSize: 12,
              fontFamily: "Inter, sans-serif", outline: "none", width: 200,
            }}
          />
        </div>
      </div>

      {/* Findings List */}
      <div className="fade-in-delay-2" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {filtered.map((f) => (
          <div key={f.id} className="finding-card" onClick={() => setSelectedFinding({ ...f, ...MOCK_DETAILS[f.id] })}>
            <div className={`finding-card-icon ${f.severity}`}>
              <span className="material-symbols-outlined" style={{ fontSize: 20 }}>
                {f.severity === "critical" ? "error" : f.severity === "high" ? "warning" : "info"}
              </span>
            </div>
            <div className="finding-card-body">
              <div className="finding-card-title">{f.title}</div>
              <div className="finding-card-meta">{f.module} • Score: {f.score}</div>
            </div>
            <div className="finding-card-score">{f.score}</div>
          </div>
        ))}
        {filtered.length === 0 && (
          <div style={{ textAlign: "center", padding: 40, color: "var(--text-dim)" }}>No findings match your filters</div>
        )}
      </div>

      {/* Finding Detail Modal */}
      {selectedFinding && (
        <div className="modal-overlay" onClick={() => setSelectedFinding(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 20 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <span className={`badge ${selectedFinding.severity}`} style={{ fontSize: 12, padding: "5px 14px" }}>
                  {selectedFinding.severity}
                </span>
                <span style={{ fontSize: 28, fontWeight: 800, color: "var(--text-primary)" }}>{selectedFinding.score}</span>
              </div>
              <button onClick={() => setSelectedFinding(null)} style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer" }}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 6 }}>{selectedFinding.title}</h3>
            <p className="mono" style={{ marginBottom: 20 }}>{selectedFinding.module}</p>

            {selectedFinding.path && (
              <div style={{ marginBottom: 16 }}>
                <div style={{ fontSize: 11, color: "var(--text-dim)", marginBottom: 4, textTransform: "uppercase", letterSpacing: 1 }}>Path</div>
                <code className="mono" style={{ background: "var(--bg-card)", padding: "6px 10px", borderRadius: 4, display: "block", wordBreak: "break-all" }}>
                  {selectedFinding.path}
                </code>
              </div>
            )}

            {selectedFinding.hash && (
              <div style={{ marginBottom: 16 }}>
                <div style={{ fontSize: 11, color: "var(--text-dim)", marginBottom: 4, textTransform: "uppercase", letterSpacing: 1 }}>SHA256</div>
                <code className="mono" style={{ background: "var(--bg-card)", padding: "6px 10px", borderRadius: 4, display: "block" }}>
                  {selectedFinding.hash}
                </code>
              </div>
            )}

            {selectedFinding.explanation && (
              <div style={{ marginBottom: 16 }}>
                <div style={{ fontSize: 11, color: "var(--text-dim)", marginBottom: 4, textTransform: "uppercase", letterSpacing: 1 }}>Explanation</div>
                <p style={{ fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.6 }}>{selectedFinding.explanation}</p>
              </div>
            )}

            {selectedFinding.falsePositive && (
              <div style={{ marginBottom: 16 }}>
                <div style={{ fontSize: 11, color: "var(--text-dim)", marginBottom: 4, textTransform: "uppercase", letterSpacing: 1 }}>False Positive Likelihood</div>
                <p style={{ fontSize: 13, color: "var(--text-secondary)" }}>{selectedFinding.falsePositive}</p>
              </div>
            )}

            {selectedFinding.recommendation && (
              <div style={{ background: "var(--accent-glow)", padding: 14, borderRadius: "var(--radius)", border: "1px solid rgba(59,130,246,0.2)" }}>
                <div style={{ fontSize: 11, color: "var(--accent-light)", marginBottom: 4, textTransform: "uppercase", letterSpacing: 1, fontWeight: 600 }}>Recommended Action</div>
                <p style={{ fontSize: 13, color: "var(--text-secondary)" }}>{selectedFinding.recommendation}</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

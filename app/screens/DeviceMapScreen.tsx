"use client";

import { useEffect, useState } from "react";

interface DeviceNode {
  name: string;
  icon: string;
  info?: string;
  flagged?: boolean;
  severity?: string;
  children?: DeviceNode[];
}

type SystemInfoResult = {
  tree?: DeviceNode;
  stats?: { total: number; flagged: number; pcie: number };
};

type ElectronApi = {
  invokeAsync?: (channel: "get-system-info") => Promise<SystemInfoResult | null>;
};

const getElectronApi = () => {
  if (typeof window === "undefined") return undefined;
  return (window as Window & { electron?: ElectronApi }).electron;
};

function TreeNode({ node, depth = 0 }: { node: DeviceNode; depth?: number }) {
  return (
    <div>
      <div
        className={`device-tree-item ${node.flagged ? "flagged" : ""}`}
        style={{ paddingLeft: depth * 20 + 12 }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span className="material-symbols-outlined" style={{
            fontSize: 18,
            color: node.flagged ? `var(--${node.severity || "high"})` : "var(--accent-light)"
          }}>{node.icon}</span>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ fontWeight: 500, color: node.flagged ? `var(--${node.severity || "high"})` : "var(--text-primary)", fontSize: 13 }}>
                {node.name}
              </span>
              {node.flagged && <span className={`badge ${node.severity || "high"}`} style={{ fontSize: 9 }}>flagged</span>}
            </div>
            {node.info && <div className="mono" style={{ fontSize: 11, marginTop: 2 }}>{node.info}</div>}
          </div>
        </div>
      </div>
      {node.children && (
        <div className="device-tree-children">
          {node.children.map((child, i) => (
            <TreeNode key={i} node={child} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function DeviceMapScreen() {
  const [deviceTree, setDeviceTree] = useState<DeviceNode | null>(null);
  const [stats, setStats] = useState({ total: 0, flagged: 0, pcie: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const electron = getElectronApi();
        if (electron && electron.invokeAsync) {
          const data = await electron.invokeAsync("get-system-info");
          if (data && data.tree) {
            setDeviceTree(data.tree);
            if (data.stats) setStats(data.stats);
            setLoading(false);
            return;
          }
        }
        
        // Fallback for Web Browser testing or if Electron fails
        setTimeout(() => {
          setDeviceTree({
            name: "System", icon: "computer", info: "Simulated Web Environment",
            children: [
              { name: "CPU", icon: "memory", info: "Intel Core i9-14900K (24 Cores)" },
              { name: "Memory", icon: "memory_alt", info: "64 GB DDR5-6000 RAM" },
              { 
                name: "Graphics", icon: "videocam", 
                children: [
                  { name: "GPU", icon: "developer_board", info: "NVIDIA GeForce RTX 4090 (24576 MB)" }
                ]
              },
              {
                name: "Storage", icon: "storage", 
                children: [
                  { name: "NVMe", icon: "hard_drive", info: "Samsung SSD 990 PRO 2TB" },
                  { name: "Drive", icon: "hard_drive", info: "WD Black SN850X 4TB" }
                ]
              },
              {
                name: "Network Adapters", icon: "lan",
                children: [
                  { name: "Ethernet", icon: "settings_ethernet", info: "Intel Ethernet Controller I225-V" },
                  { name: "Wi-Fi", icon: "wifi", info: "Intel Wi-Fi 6 AX200", flagged: true, severity: "high" }
                ]
              },
              {
                name: "Direct Memory Access", icon: "settings_input_component", flagged: true, severity: "critical",
                children: [
                  { name: "PCIe Screamer", icon: "memory", info: "Anomalous TLP requests detected", flagged: true, severity: "critical" }
                ]
              }
            ]
          });
          setStats({ total: 12, flagged: 2, pcie: 4 });
          setLoading(false);
        }, 1500);

      } catch (err) {
        console.error("Failed to load system info", err);
        setLoading(false);
      }
    }
    loadData();
  }, []);

  return (
    <div style={{ maxWidth: 800, margin: "0 auto" }}>
      <div className="fade-in" style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 6 }}>
          <span className="material-symbols-outlined" style={{ fontSize: 22, verticalAlign: "middle", marginRight: 8, color: "var(--cyan)" }}>device_hub</span>
          Device Map
        </h2>
        <p style={{ fontSize: 13, color: "var(--text-muted)" }}>Hardware topology and system components</p>
      </div>

      <div className="glass-card fade-in-delay-1" style={{ padding: 20, minHeight: 400 }}>
        {loading ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: 300, color: "var(--text-dim)" }}>
            <span className="material-symbols-outlined" style={{ fontSize: 32, animation: "spin 2s linear infinite", marginBottom: 12 }}>progress_activity</span>
            Scanning hardware topology...
          </div>
        ) : deviceTree ? (
          <TreeNode node={deviceTree} />
        ) : (
          <div style={{ textAlign: "center", padding: 40, color: "var(--critical)" }}>
            Failed to load hardware information.
          </div>
        )}
      </div>

      <div className="fade-in-delay-2" style={{ marginTop: 16, display: "flex", gap: 12 }}>
        <div className="glass-card" style={{ flex: 1, padding: 16, textAlign: "center" }}>
          <div style={{ fontSize: 11, color: "var(--text-dim)", marginBottom: 4 }}>Total Devices Found</div>
          <div style={{ fontSize: 24, fontWeight: 700 }}>{loading ? "-" : stats.total}</div>
        </div>
        <div className="glass-card" style={{ flex: 1, padding: 16, textAlign: "center" }}>
          <div style={{ fontSize: 11, color: "var(--text-dim)", marginBottom: 4 }}>Flagged / Unknown</div>
          <div style={{ fontSize: 24, fontWeight: 700, color: stats.flagged > 0 ? "var(--high)" : "var(--clean)" }}>
            {loading ? "-" : stats.flagged}
          </div>
        </div>
        <div className="glass-card" style={{ flex: 1, padding: 16, textAlign: "center" }}>
          <div style={{ fontSize: 11, color: "var(--text-dim)", marginBottom: 4 }}>PCIe & Network Adapters</div>
          <div style={{ fontSize: 24, fontWeight: 700 }}>{loading ? "-" : stats.pcie}</div>
        </div>
      </div>
    </div>
  );
}

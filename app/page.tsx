"use client";

import { useState, useCallback } from "react";
import Titlebar from "./components/Titlebar";
import Sidebar from "./components/Sidebar";
import WelcomeScreen from "./screens/WelcomeScreen";
import LiveScanScreen from "./screens/LiveScanScreen";
import DashboardScreen from "./screens/DashboardScreen";
import ReportScreen from "./screens/ReportScreen";
import DeviceMapScreen from "./screens/DeviceMapScreen";
import ExportScreen from "./screens/ExportScreen";
import SteamScreen from "./screens/SteamScreen";
import ActivityScreen from "./screens/ActivityScreen";
import { LanguageProvider } from "./i18n";

const MOCK_FINDINGS = [
  { id: "f1", title: "Unsigned process from temp directory", severity: "medium", module: "Process Scanner", score: 45 },
  { id: "f2", title: "Suspicious kernel driver loaded", severity: "critical", module: "Driver Scanner", score: 92 },
  { id: "f3", title: "Windows Defender disabled", severity: "high", module: "Security Posture", score: 71 },
  { id: "f4", title: "Kernel DMA Protection disabled", severity: "high", module: "DMA Scanner", score: 78 },
  { id: "f5", title: "Event log recently cleared", severity: "medium", module: "Anti-forensics", score: 55 },
  { id: "f6", title: "Memory Integrity (HVCI) disabled", severity: "high", module: "Security Posture", score: 68 },
  { id: "f7", title: "Unknown PCIe device detected", severity: "medium", module: "DMA Scanner", score: 52 },
  { id: "f8", title: "Process masquerading as svchost.exe", severity: "high", module: "Process Scanner", score: 82 },
];

function DefconApp() {
  const [activeScreen, setActiveScreen] = useState("welcome");
  const [scanComplete, setScanComplete] = useState(false);
  const [scanMode, setScanMode] = useState("quick");
  const [scanResults, setScanResults] = useState({
    overallScore: 72,
    status: "High Risk",
    findings: MOCK_FINDINGS,
  });

  const handleStartScan = useCallback((mode: string) => {
    setScanMode(mode);
    setActiveScreen("scan");
    setScanComplete(false);
  }, []);

  const handleScanComplete = useCallback((results: object) => {
    setScanResults(results as typeof scanResults);
    setScanComplete(true);
    setActiveScreen("dashboard");
  }, []);

  const handleCancel = useCallback(() => {
    setActiveScreen("welcome");
  }, []);

  const handleNavigate = useCallback((screen: string) => {
    setActiveScreen(screen);
  }, []);

  return (
    <>
      <Titlebar />
      <div className="app-body">
        <Sidebar activeScreen={activeScreen} onNavigate={handleNavigate} scanComplete={scanComplete} />
        <main className="content">
          {activeScreen === "welcome" && <WelcomeScreen onStartScan={handleStartScan} />}
          {activeScreen === "scan" && (
            <LiveScanScreen onScanComplete={handleScanComplete} onCancel={handleCancel} scanMode={scanMode} />
          )}
          {activeScreen === "dashboard" && (
            <DashboardScreen scanResults={scanResults} onNavigate={handleNavigate} />
          )}
          {activeScreen === "report" && <ReportScreen scanResults={scanResults} />}
          {activeScreen === "export" && <ExportScreen scanResults={scanResults} />}
          {activeScreen === "devices" && <DeviceMapScreen />}
          {activeScreen === "steam" && <SteamScreen />}
          {activeScreen === "activity" && <ActivityScreen />}
        </main>
      </div>
    </>
  );
}

export default function Home() {
  return (
    <LanguageProvider>
      <DefconApp />
    </LanguageProvider>
  );
}

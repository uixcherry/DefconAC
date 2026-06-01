"use client";

import { useState } from "react";
import { useI18n } from "../i18n";

interface WelcomeScreenProps {
  onStartScan: (mode: string) => void;
}

export default function WelcomeScreen({ onStartScan }: WelcomeScreenProps) {
  const [showPrivacy, setShowPrivacy] = useState(false);
  const { dict } = useI18n();

  const stats = [
    { label: dict.welcome.primaryMetric, value: dict.welcome.primaryMetricValue, icon: "sports_esports" },
    { label: dict.welcome.secondaryMetric, value: dict.welcome.secondaryMetricValue, icon: "translate" },
    { label: dict.welcome.tertiaryMetric, value: dict.welcome.tertiaryMetricValue, icon: "lock" },
  ];

  return (
    <div className="home-screen">
      <section className="home-hero fade-in">
        <div className="home-hero-copy">
          <div className="eyebrow">
            <span className="material-symbols-outlined">shield</span>
            {dict.welcome.badge}
          </div>
          <h1>{dict.welcome.title}</h1>
          <p>{dict.welcome.subtitle}</p>
        </div>

        <div className="home-signal-panel" aria-label="Defcon scan summary">
          {stats.map((item) => (
            <div className="home-signal" key={item.label}>
              <span className="material-symbols-outlined">{item.icon}</span>
              <div>
                <div>{item.label}</div>
                <strong>{item.value}</strong>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="home-grid">
        <div className="glass-card home-coverage fade-in-delay-1">
          <div className="section-heading">
            <span className="material-symbols-outlined">verified</span>
            <h2>{dict.welcome.checksTitle}</h2>
          </div>
          <div className="coverage-grid">
            {dict.welcome.checks.map((item) => (
              <div className="coverage-item" key={item.text}>
                <span className="material-symbols-outlined">{item.icon}</span>
                <span>{item.text}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-card home-privacy fade-in-delay-2">
          <div className="section-heading clean">
            <span className="material-symbols-outlined">lock</span>
            <h2>{dict.welcome.privacyTitle}</h2>
          </div>
          <p>{dict.welcome.privacyText}</p>
          <button
            className="text-action"
            type="button"
            onClick={() => setShowPrivacy((value) => !value)}
          >
            {showPrivacy ? dict.welcome.hidePrivacy : dict.welcome.showPrivacy}
          </button>
          {showPrivacy && (
            <ul className="privacy-list">
              {dict.welcome.privacyItems.map((item) => (
                <li key={item}>
                  <span className="material-symbols-outlined">block</span>
                  {item}
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="home-action-panel fade-in-delay-3">
        <button className="btn btn-primary btn-lg" onClick={() => onStartScan("standard")}>
          <span className="material-symbols-outlined">radar</span>
          {dict.common.startScan}
        </button>
        <p className="scan-agreement">{dict.welcome.agreement}</p>
      </section>
    </div>
  );
}

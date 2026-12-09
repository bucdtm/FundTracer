import React, { useEffect, useState } from 'react';
import { useData } from '../context/DataContext';

const ACCENT_PALETTES = {
  purple: { primary: '#7c3aed', light: '#a78bfa', glow: 'rgba(124, 58, 237, 0.22)' },
  blue: { primary: '#2563eb', light: '#60a5fa', glow: 'rgba(37, 99, 235, 0.22)' },
  emerald: { primary: '#059669', light: '#34d399', glow: 'rgba(5, 150, 105, 0.22)' },
  amber: { primary: '#d97706', light: '#fbbf24', glow: 'rgba(217, 119, 6, 0.20)' },
  rose: { primary: '#e11d48', light: '#fb7185', glow: 'rgba(225, 29, 72, 0.22)' },
  cyan: { primary: '#0891b2', light: '#22d3ee', glow: 'rgba(8, 145, 178, 0.22)' },
  orange: { primary: '#ea580c', light: '#fb923c', glow: 'rgba(234, 88, 12, 0.22)' }
};

export default function SplashScreen({ isReady = false }) {
  const { accentColor } = useData();
  const palette = ACCENT_PALETTES[accentColor] || ACCENT_PALETTES.purple;

  const [reducedMotion] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  const [minElapsed, setMinElapsed] = useState(false);
  const [maxTimedOut, setMaxTimedOut] = useState(false);
  const [phase, setPhase] = useState('visible'); // 'visible' | 'exiting' | 'done'

  useEffect(() => {
    const minDuration = reducedMotion ? 250 : 1650;
    const minTimer = window.setTimeout(() => setMinElapsed(true), minDuration);
    const maxTimer = window.setTimeout(() => setMaxTimedOut(true), 2500);

    return () => {
      window.clearTimeout(minTimer);
      window.clearTimeout(maxTimer);
    };
  }, [reducedMotion]);

  useEffect(() => {
    if (phase !== 'visible') return;
    if ((minElapsed && isReady) || maxTimedOut) {
      setPhase('exiting');
    }
  }, [phase, minElapsed, isReady, maxTimedOut]);

  useEffect(() => {
    if (phase !== 'exiting') return;
    const exitDuration = reducedMotion ? 100 : 420;
    const doneTimer = window.setTimeout(() => setPhase('done'), exitDuration);
    return () => window.clearTimeout(doneTimer);
  }, [phase, reducedMotion]);

  if (phase === 'done') return null;

  const isExiting = phase === 'exiting';

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Iniciando FundTracer"
      className={`fixed inset-0 z-[9999] print:hidden flex items-center justify-center overflow-hidden select-none bg-[#070B14] transition-all ease-out ${
        reducedMotion ? 'duration-100' : 'duration-[420ms]'
      } ${isExiting ? 'opacity-0 scale-[1.015] pointer-events-none' : 'opacity-100 scale-100'}`}
    >
      {/* Subtle radial depth behind the brand mark */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background: `radial-gradient(640px circle at 50% 45%, ${palette.glow}, transparent 68%)`
        }}
      />

      {/* Core brand composition */}
      <div className="relative z-10 flex flex-col items-center text-center px-6">
        {/* Architectural equity-curve crest */}
        <div
          className="w-[72px] h-[72px] rounded-[20px] bg-[#0D1322] border border-slate-400/15 flex items-center justify-center mb-6 fundtracer-crest-enter"
          style={{
            boxShadow: '0 22px 48px -12px rgba(0, 0, 0, 0.72)'
          }}
        >
          <svg
            viewBox="0 0 72 72"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="w-full h-full"
            aria-hidden="true"
          >
            {/* Subtle chart baseline references */}
            <line x1="14" y1="50" x2="58" y2="50" stroke="#94a3b8" strokeOpacity="0.14" strokeWidth="1" />
            <line x1="14" y1="36" x2="58" y2="36" stroke="#94a3b8" strokeOpacity="0.09" strokeWidth="1" strokeDasharray="2 3" />
            <line x1="14" y1="22" x2="58" y2="22" stroke="#94a3b8" strokeOpacity="0.09" strokeWidth="1" strokeDasharray="2 3" />

            {/* Ascending capital equity curve */}
            <path
              d="M16 49 L29 37 L38 43 L54 22"
              stroke={palette.light}
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="fundtracer-curve-path"
            />

            {/* Directional crest tip */}
            <path
              d="M45 22 H54 V31"
              stroke={palette.light}
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="fundtracer-arrow-path"
            />

            {/* Apex glow ring & crisp node */}
            <circle
              cx="54"
              cy="22"
              r="7.5"
              fill={palette.primary}
              className="fundtracer-apex-halo"
            />
            <circle
              cx="54"
              cy="22"
              r="3.2"
              fill="#ffffff"
              className="fundtracer-apex-dot"
            />
          </svg>
        </div>

        {/* Brand wordmark */}
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-[-0.03em] text-white leading-none fundtracer-wordmark-enter">
          FundTracer
        </h1>

        {/* Concise subtitle */}
        <p className="mt-3 text-sm font-medium text-slate-400 tracking-[-0.01em] fundtracer-subtitle-enter">
          Control de cuentas de fondeo y fiscalidad
        </p>

        {/* Minimalist progress rail */}
        <div className="mt-8 w-48 h-[3px] rounded-full bg-slate-800/90 overflow-hidden fundtracer-rail-enter">
          <div
            className="h-full rounded-full fundtracer-progress-bar"
            style={{
              backgroundColor: palette.light,
              boxShadow: `0 0 10px ${palette.glow}`
            }}
          />
        </div>

        {/* Quiet status caption */}
        <span className="mt-3 text-xs font-medium text-slate-500 fundtracer-subtitle-enter">
          Preparando tu portafolio…
        </span>
      </div>
    </div>
  );
}

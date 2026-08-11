import React from 'react';
import { motion } from 'framer-motion';

const MotionDiv = motion.div;

const itemVariants = {
  hidden: { y: 20, opacity: 0 },
  visible: { y: 0, opacity: 1 },
};

// --- Stat Card ---
export const StatCard = ({ icon, label, value, unit, color, bg, subtitle }) => (
  <MotionDiv variants={itemVariants} className="premium-card bg-white/[0.01] p-8 hover:bg-white/[0.03]">
    <div className={`${bg} ${color} mb-6 w-fit rounded-2xl p-4 shadow-xl`}>{icon}</div>
    <div>
      <p className="mb-2 text-[10px] font-black uppercase tracking-[0.3em] text-slate-500">{label}</p>
      <div className="flex items-baseline gap-2">
        <h3 className="text-4xl font-black tracking-tighter text-white">{value}</h3>
        <span className="text-xs font-bold uppercase tracking-widest text-slate-600">{unit}</span>
      </div>
      {subtitle && <p className="mt-2 text-[10px] text-slate-500">{subtitle}</p>}
    </div>
  </MotionDiv>
);

// --- Sidebar Link ---
export const SidebarLink = ({ icon, label, active, onClick, badge }) => (
  <button
    onClick={onClick}
    className={`flex w-full items-center gap-4 rounded-2xl p-4 transition-all ${
      active ? 'bg-cyan-500/10 text-cyan-400' : 'text-slate-500 hover:bg-white/5 hover:text-white'
    }`}
  >
    {icon}
    <span className="text-[11px] font-black uppercase tracking-[0.2em]">{label}</span>
    {badge && (
      <span className="ml-auto rounded-full bg-rose-500 px-2 py-0.5 text-[9px] font-black text-white">{badge}</span>
    )}
  </button>
);

// --- Legend Item ---
export const LegendItem = ({ color, label }) => (
  <div className="flex items-center gap-2">
    <div className={`h-2 w-2 rounded-full ${color}`} />
    <span className="text-[10px] font-black tracking-widest text-slate-500">{label}</span>
  </div>
);

// --- Insight Block ---
export const InsightBlock = ({ label, value, color, icon }) => (
  <div className="rounded-3xl border border-white/5 bg-white/5 p-6">
    <label className="mb-3 block text-[9px] font-black uppercase tracking-[0.3em] text-slate-500">
      {label}
    </label>
    <div className="flex items-center justify-between">
      <span className="text-3xl font-black tracking-tighter text-white">{value}</span>
      {icon || (
        <div className={`h-2 w-2 rounded-full shadow-[0_0_10px_currentColor] ${
          color === 'cyan' ? 'bg-cyan-500 text-cyan-500' : color === 'rose' ? 'bg-rose-500 text-rose-500' : 'bg-emerald-500 text-emerald-500'
        }`} />
      )}
    </div>
  </div>
);

// --- Node / Device Item ---
export const NodeItem = ({ name, status, isActive, isAlarm, battery, subtitle }) => (
  <div className="flex items-center justify-between rounded-2xl border border-white/5 bg-white/5 p-4">
    <div>
      <span className="text-xs font-bold text-slate-400">{name}</span>
      {subtitle && <p className="text-[10px] text-slate-600 mt-1">{subtitle}</p>}
    </div>
    <div className="flex items-center gap-3">
      {battery !== undefined && (
        <div className="flex items-center gap-1">
          <div className="h-3 w-6 rounded-sm border border-white/10 p-[1px]">
            <div className={`h-full rounded-[1px] ${battery > 60 ? 'bg-emerald-500' : battery > 30 ? 'bg-amber-500' : 'bg-rose-500'}`} style={{ width: `${battery}%` }} />
          </div>
          <span className="text-[9px] text-slate-500">{battery}%</span>
        </div>
      )}
      <span className={`rounded-md px-2 py-1 text-[9px] font-black uppercase ${
        isActive ? 'bg-emerald-500/10 text-emerald-400' : isAlarm ? 'bg-rose-500/10 text-rose-400' : 'bg-white/5 text-slate-500'
      }`}>
        {status}
      </span>
    </div>
  </div>
);

// --- Risk Meter (Radial Gauge) ---
export const RiskMeter = ({ score = 0 }) => {
  const circumference = 2 * Math.PI * 54;
  const offset = circumference - (score / 100) * circumference;
  const color = score > 70 ? '#f43f5e' : score > 40 ? '#f59e0b' : '#10b981';

  return (
    <div className="relative flex items-center justify-center">
      <svg width="140" height="140" className="-rotate-90">
        <circle cx="70" cy="70" r="54" fill="none" stroke="#ffffff08" strokeWidth="10" />
        <circle cx="70" cy="70" r="54" fill="none" stroke={color} strokeWidth="10"
          strokeDasharray={circumference} strokeDashoffset={offset} strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.8s ease, stroke 0.5s ease' }} />
      </svg>
      <div className="absolute flex flex-col items-center">
        <span className="text-3xl font-black text-white">{score}</span>
        <span className="text-[9px] font-bold uppercase tracking-widest text-slate-500">Risk</span>
      </div>
    </div>
  );
};

// --- Weather Widget ---
export const WeatherWidget = ({ weather }) => {
  if (!weather) return null;
  const icons = { Clear: '☀️', Cloudy: '☁️', Rain: '🌧️', Storm: '⛈️' };
  return (
    <div className="rounded-2xl border border-white/5 bg-white/5 p-5">
      <p className="mb-3 text-[9px] font-black uppercase tracking-[0.3em] text-slate-500">Weather Correlation</p>
      <div className="flex items-center gap-4">
        <span className="text-4xl">{icons[weather.condition] || '🌡️'}</span>
        <div>
          <p className="text-lg font-black text-white">{weather.ambient_temp}°C</p>
          <p className="text-[10px] text-slate-500">{weather.condition} · {weather.humidity}% humidity</p>
        </div>
      </div>
      {weather.weather_risk_factor > 0 && (
        <div className="mt-3 rounded-lg bg-amber-500/10 px-3 py-2 text-[10px] font-bold text-amber-400">
          ⚠️ Weather risk factor: +{weather.weather_risk_factor}%
        </div>
      )}
    </div>
  );
};

// --- Financial Ticker ---
export const FinancialTicker = ({ totalLoss, financialImpact }) => (
  <div className="rounded-2xl border border-white/5 bg-gradient-to-br from-rose-500/5 to-transparent p-5">
    <p className="mb-2 text-[9px] font-black uppercase tracking-[0.3em] text-slate-500">Financial Impact</p>
    <div className="flex items-baseline gap-2">
      <span className="text-3xl font-black text-rose-400">₹{financialImpact}</span>
      <span className="text-[10px] text-slate-500">lost</span>
    </div>
    <p className="mt-2 text-[10px] text-slate-500">{totalLoss} liters wasted since session start</p>
  </div>
);

// --- Zone Map (SVG Schematic) ---
export const ZoneMap = ({ zones, activeZone }) => (
  <div className="relative rounded-2xl border border-white/5 bg-white/[0.02] p-6 overflow-hidden">
    <p className="mb-4 text-[9px] font-black uppercase tracking-[0.3em] text-slate-500">Pipe Network Schematic</p>
    <svg viewBox="0 0 400 250" className="w-full">
      {/* Pipes */}
      <line x1="80" y1="60" x2="200" y2="60" stroke="#ffffff10" strokeWidth="3" />
      <line x1="200" y1="60" x2="200" y2="180" stroke="#ffffff10" strokeWidth="3" />
      <line x1="200" y1="60" x2="330" y2="100" stroke="#ffffff10" strokeWidth="3" />
      <line x1="80" y1="60" x2="80" y2="180" stroke="#ffffff10" strokeWidth="3" />
      <line x1="80" y1="180" x2="200" y2="180" stroke="#ffffff10" strokeWidth="3" />

      {/* Animated flow particles */}
      <circle r="3" fill="#22d3ee" opacity="0.8">
        <animateMotion dur="3s" repeatCount="indefinite" path="M80,60 L200,60 L200,180" />
      </circle>
      <circle r="3" fill="#22d3ee" opacity="0.6">
        <animateMotion dur="4s" repeatCount="indefinite" path="M200,60 L330,100" />
      </circle>
      <circle r="2" fill="#8b5cf6" opacity="0.6">
        <animateMotion dur="3.5s" repeatCount="indefinite" path="M80,60 L80,180 L200,180" />
      </circle>

      {/* Zone Nodes */}
      {[
        { x: 80, y: 60, label: 'Inlet', id: 'zone-A' },
        { x: 200, y: 60, label: 'Hub', id: 'zone-B' },
        { x: 200, y: 180, label: 'Residential', id: 'zone-C' },
        { x: 330, y: 100, label: 'Industrial', id: 'zone-D' },
        { x: 80, y: 180, label: 'Tank', id: 'zone-E' },
      ].map((node) => {
        const isActive = activeZone?.id === node.id;
        return (
          <g key={node.id}>
            {isActive && <circle cx={node.x} cy={node.y} r="20" fill="#f43f5e" opacity="0.15">
              <animate attributeName="r" values="16;24;16" dur="1.5s" repeatCount="indefinite" />
              <animate attributeName="opacity" values="0.2;0.05;0.2" dur="1.5s" repeatCount="indefinite" />
            </circle>}
            <circle cx={node.x} cy={node.y} r="10" fill={isActive ? '#f43f5e' : '#22d3ee'} opacity={isActive ? 1 : 0.6}
              stroke={isActive ? '#f43f5e' : '#22d3ee'} strokeWidth="2" />
            <text x={node.x} y={node.y + 24} textAnchor="middle" fill="#94a3b8" fontSize="9" fontWeight="bold">
              {node.label}
            </text>
          </g>
        );
      })}
    </svg>
  </div>
);

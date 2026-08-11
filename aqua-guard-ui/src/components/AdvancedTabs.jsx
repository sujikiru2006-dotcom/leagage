import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Brain, CloudRain, DollarSign, Zap, Wrench, MapPin, FlaskConical, Activity } from 'lucide-react';
import { RiskMeter, WeatherWidget, FinancialTicker, ZoneMap, NodeItem, InsightBlock } from './AdvancedWidgets';
import { Area, AreaChart, ResponsiveContainer, CartesianGrid, XAxis, YAxis, Tooltip, Bar, BarChart, Line, LineChart } from 'recharts';
import { getDevices, predict } from '../services/api';

const MotionDiv = motion.div;

// --- TRACKING TAB ---
export const TrackingTab = ({ stats, liveData, totalLoss, financialImpact, weather, activeZone, forecast }) => (
  <div className="space-y-8">
    <div className="grid grid-cols-3 gap-6">
      <ZoneMap zones={[]} activeZone={activeZone} />
      <div className="space-y-6">
        <FinancialTicker totalLoss={totalLoss} financialImpact={financialImpact} />
        <WeatherWidget weather={weather} />
      </div>
      <div className="space-y-6">
        <div className="rounded-2xl border border-white/5 bg-white/5 p-5">
          <p className="mb-3 text-[9px] font-black uppercase tracking-[0.3em] text-slate-500">Active Zone</p>
          <p className="text-xl font-black text-white">{activeZone?.name || 'N/A'}</p>
          <p className="text-[10px] text-slate-500 mt-1">{activeZone?.type || ''}</p>
        </div>
        <div className="rounded-2xl border border-white/5 bg-white/5 p-5">
          <p className="mb-3 text-[9px] font-black uppercase tracking-[0.3em] text-slate-500">Category</p>
          <p className={`text-xl font-black ${stats.category === 'Normal' ? 'text-emerald-400' : 'text-rose-400'}`}>{stats.category || 'Normal'}</p>
        </div>
        <RiskMeter score={stats.risk_score || 0} />
      </div>
    </div>
    {/* Forecast Chart */}
    {forecast && forecast.length > 0 && (
      <MotionDiv initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="premium-card bg-white/[0.01] p-8">
        <h3 className="mb-6 text-lg font-black text-white">AI Forecast — Next 18 Seconds</h3>
        <div className="h-[200px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={forecast}>
              <CartesianGrid strokeDasharray="5 5" stroke="#ffffff05" />
              <XAxis dataKey="time" stroke="#475569" fontSize={10} />
              <YAxis stroke="#475569" fontSize={10} />
              <Tooltip contentStyle={{ backgroundColor: '#0a0a0a', border: '1px solid #ffffff10', borderRadius: 12 }} />
              <Line type="monotone" dataKey="flow" stroke="#22d3ee" strokeWidth={2} strokeDasharray="5 5" dot={false} />
              <Line type="monotone" dataKey="pressure" stroke="#8b5cf6" strokeWidth={2} strokeDasharray="5 5" dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </MotionDiv>
    )}
  </div>
);

// --- HEALTH HUB TAB ---
export const HealthHubTab = () => {
  const [devices, setDevices] = React.useState([]);
  React.useEffect(() => { getDevices().then(r => setDevices(r.data)); }, []);
  return (
    <div className="space-y-8">
      <div className="grid grid-cols-4 gap-4">
        {[
          { label: 'Total Devices', value: devices.length, color: 'text-cyan-400' },
          { label: 'Healthy', value: devices.filter(d => d.health === 'Healthy').length, color: 'text-emerald-400' },
          { label: 'Warning', value: devices.filter(d => d.health === 'Warning' || d.health === 'Fair').length, color: 'text-amber-400' },
          { label: 'Critical', value: devices.filter(d => d.health === 'Critical').length, color: 'text-rose-400' },
        ].map((s, i) => (
          <div key={i} className="rounded-2xl border border-white/5 bg-white/[0.02] p-6 text-center">
            <p className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-500 mb-2">{s.label}</p>
            <p className={`text-4xl font-black ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>
      <div className="premium-card bg-white/[0.01] p-6">
        <h3 className="text-lg font-black text-white mb-6">Predictive Maintenance Schedule</h3>
        <div className="space-y-3">
          {devices.map(d => (
            <div key={d.id} className="flex items-center justify-between rounded-xl border border-white/5 bg-white/[0.02] p-4">
              <div className="flex items-center gap-4">
                <div className={`w-2 h-2 rounded-full ${d.health === 'Healthy' ? 'bg-emerald-500' : d.health === 'Critical' ? 'bg-rose-500' : 'bg-amber-500'}`} />
                <div>
                  <p className="text-sm font-bold text-white">{d.name}</p>
                  <p className="text-[10px] text-slate-500">{d.type} · {d.firmware}</p>
                </div>
              </div>
              <div className="flex items-center gap-6">
                <div className="text-right">
                  <div className="flex items-center gap-1">
                    <div className="h-3 w-8 rounded-sm border border-white/10 p-[1px]">
                      <div className={`h-full rounded-[1px] ${d.battery > 60 ? 'bg-emerald-500' : d.battery > 30 ? 'bg-amber-500' : 'bg-rose-500'}`} style={{ width: `${d.battery}%` }} />
                    </div>
                    <span className="text-[10px] text-slate-500">{d.battery}%</span>
                  </div>
                </div>
                <div className="text-right">
                  <p className={`text-sm font-bold ${d.days_until_maintenance < 30 ? 'text-rose-400' : d.days_until_maintenance < 60 ? 'text-amber-400' : 'text-emerald-400'}`}>
                    {d.days_until_maintenance}d
                  </p>
                  <p className="text-[9px] text-slate-500">until service</p>
                </div>
                <span className={`rounded-md px-2 py-1 text-[9px] font-black uppercase ${d.health === 'Healthy' ? 'bg-emerald-500/10 text-emerald-400' : d.health === 'Critical' ? 'bg-rose-500/10 text-rose-400' : 'bg-amber-500/10 text-amber-400'}`}>
                  {d.health}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// --- STRESS TEST TAB ---
export const StressTestTab = () => {
  const [inputs, setInputs] = useState({ flow_rate: 30, pressure: 50, temperature: 20 });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const runTest = async () => {
    setLoading(true);
    const res = await predict(inputs);
    setResult(res.data);
    setLoading(false);
  };

  return (
    <div className="grid grid-cols-2 gap-8 max-w-5xl">
      <div className="premium-card bg-white/[0.01] p-8 space-y-6">
        <h3 className="text-xl font-black text-white flex items-center gap-3"><FlaskConical size={20} className="text-violet-400" /> Leak Simulation Lab</h3>
        <p className="text-xs text-slate-500">Adjust sensor values to test how the AI model responds to different scenarios.</p>
        {['flow_rate', 'pressure', 'temperature'].map(key => (
          <div key={key}>
            <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 mb-2 block">
              {key.replace('_', ' ')} — {inputs[key]}
            </label>
            <input type="range" min={0} max={key === 'temperature' ? 50 : 100} step={0.1}
              value={inputs[key]} onChange={e => setInputs(p => ({ ...p, [key]: +e.target.value }))}
              className="w-full h-2 rounded-full appearance-none bg-white/10 accent-cyan-500" />
          </div>
        ))}
        <button onClick={runTest} disabled={loading}
          className="w-full rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-6 py-4 text-xs font-black uppercase tracking-[0.2em] text-white shadow-lg hover:shadow-cyan-500/20 transition-all active:scale-95 disabled:opacity-50">
          {loading ? 'Analyzing...' : 'Run AI Diagnosis'}
        </button>
      </div>
      <div className="space-y-6">
        {result ? (
          <>
            <div className={`premium-card p-8 ${result.status !== 'Normal' ? 'border-rose-500/30 bg-rose-500/5' : 'bg-white/[0.01]'}`}>
              <p className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 mb-3">AI Verdict</p>
              <p className={`text-3xl font-black ${result.status !== 'Normal' ? 'text-rose-400' : 'text-emerald-400'}`}>{result.status}</p>
              <p className="text-sm text-slate-400 mt-2">Category: <span className="text-white font-bold">{result.category}</span></p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <InsightBlock label="Risk Score" value={`${result.risk_score}%`} color={result.risk_score > 50 ? 'rose' : 'emerald'} />
              <WeatherWidget weather={result.weather} />
            </div>
          </>
        ) : (
          <div className="premium-card bg-white/[0.01] p-12 flex flex-col items-center justify-center text-center h-full">
            <Activity size={48} className="text-slate-700 mb-4" />
            <p className="text-sm text-slate-500">Adjust the sliders and run the diagnosis to see the AI's response</p>
          </div>
        )}
      </div>
    </div>
  );
};

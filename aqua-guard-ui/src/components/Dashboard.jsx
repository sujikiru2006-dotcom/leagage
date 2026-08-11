import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Activity, Brain, Download, Droplets, Gauge, History, LayoutDashboard, LogOut, Monitor, Settings, ShieldAlert, Thermometer, Crosshair, HeartPulse, FlaskConical } from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { generateAdvancedTick, getLogs, WS_URL } from '../services/api';
import { StatCard, SidebarLink, LegendItem, InsightBlock, NodeItem, RiskMeter, WeatherWidget } from './AdvancedWidgets';
import { TrackingTab, HealthHubTab, StressTestTab } from './AdvancedTabs';

const containerVariants = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.1 } } };
const itemVariants = { hidden: { y: 20, opacity: 0 }, visible: { y: 0, opacity: 1 } };
const MotionAside = motion.aside;
const MotionDiv = motion.div;

const Dashboard = ({ onLogout }) => {
  const [liveData, setLiveData] = useState([]);
  const [stats, setStats] = useState({ flow: 0, pressure: 0, temp: 0, status: 'Normal', risk_score: 0, category: 'Normal' });
  const [logs, setLogs] = useState([]);
  const [isSimulating, setIsSimulating] = useState(false);
  const [activeTab, setActiveTab] = useState('Neural Hub');
  const [totalLoss, setTotalLoss] = useState(0);
  const [financialImpact, setFinancialImpact] = useState(0);
  const [weather, setWeather] = useState(null);
  const [activeZone, setActiveZone] = useState(null);
  const [forecast, setForecast] = useState([]);
  const ws = useRef(null);
  const fallbackTimer = useRef(null);
  const lossRef = useRef(0);

  const applyTelemetry = (data) => {
    setStats({
      flow: data.flow_rate,
      pressure: data.pressure,
      temp: data.temperature,
      status: data.status,
      risk_score: data.risk_score,
      category: data.category
    });

    setLiveData(prev => [...prev, { time: data.timestamp, flow: data.flow_rate, pressure: data.pressure }].slice(-30));
    setTotalLoss(data.water_loss_total);
    lossRef.current = data.water_loss_total;
    setFinancialImpact(data.financial_impact);
    setWeather(data.weather);
    setActiveZone(data.active_zone);
    setForecast(data.forecast);
  };

  const startFallbackSimulation = () => {
    if (fallbackTimer.current) clearInterval(fallbackTimer.current);
    setIsSimulating(true);
    fallbackTimer.current = setInterval(() => {
      applyTelemetry(generateAdvancedTick(lossRef.current));
    }, 3000);
  };

  useEffect(() => {
    let cancelled = false;
    getLogs()
      .then(r => { if (!cancelled) setLogs(r.data); })
      .catch(error => {
        if (error.status === 401) {
          localStorage.removeItem('aqua_token');
          onLogout();
          return;
        }
        console.error(error);
      });
    if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission().catch(() => {});
    return () => {
      cancelled = true;
      if (ws.current) ws.current.close();
      if (fallbackTimer.current) clearInterval(fallbackTimer.current);
    };
  }, []);

  const toggleSimulation = () => {
    if (isSimulating) { 
      if (ws.current) ws.current.close(); 
      if (fallbackTimer.current) clearInterval(fallbackTimer.current);
      ws.current = null; 
      fallbackTimer.current = null;
      setIsSimulating(false); 
      return; 
    }
    
    const token = localStorage.getItem('aqua_token');
    if (!token) { onLogout(); return; }

    try {
      const socket = new WebSocket(WS_URL(token));
      ws.current = socket;

      socket.onopen = () => {
        console.log("Connected to AI Neural Stream");
        setIsSimulating(true);
      };

      socket.onmessage = (event) => {
        const data = JSON.parse(event.data);
        applyTelemetry(data);

        if (data.status === 'Leak Detected' && 'Notification' in window && Notification.permission === 'granted') {
          new Notification('🚨 ' + data.category, { 
            body: `Risk: ${data.risk_score}% | Zone: ${data.active_zone?.name}` 
          });
        }
      };

      socket.onclose = () => {
        console.log("AI Neural Stream Disconnected");
        if (!fallbackTimer.current) setIsSimulating(false);
        ws.current = null;
      };

      socket.onerror = (err) => {
        console.error("AI Stream Error:", err);
        if (ws.current) ws.current.close();
        ws.current = null;
        startFallbackSimulation();
      };

    } catch (error) {
      console.error("Failed to establish AI stream:", error);
      startFallbackSimulation();
    }
  };

  const exportCSV = () => {
    const csv = `data:text/csv;charset=utf-8,Timestamp,Flow,Pressure,Status\n${logs.map(e => `${e.timestamp},${e.flow},${e.pressure},${e.status}`).join('\n')}`;
    const link = document.createElement('a'); link.href = encodeURI(csv); link.download = 'aquaguard_audit.csv';
    document.body.appendChild(link); link.click(); link.remove();
  };

  const tabs = [
    { id: 'Neural Hub', icon: <LayoutDashboard size={20} /> },
    { id: 'Tracking', icon: <Crosshair size={20} />, badge: stats.status !== 'Normal' ? '!' : null },
    { id: 'Health Hub', icon: <HeartPulse size={20} /> },
    { id: 'Device Grid', icon: <Monitor size={20} /> },
    { id: 'Stress Test', icon: <FlaskConical size={20} /> },
    { id: 'Audit Logs', icon: <History size={20} /> },
    { id: 'Configuration', icon: <Settings size={20} /> },
  ];

  return (
    <div className="flex h-screen overflow-hidden bg-[#050505] font-sans text-slate-200">
      <MotionAside initial={{ x: -50 }} animate={{ x: 0 }} className="relative z-10 flex w-80 flex-col border-r border-white/5 bg-white/[0.01] p-8 backdrop-blur-3xl">
        <div className="mb-12 flex items-center gap-4">
          <div className="rounded-2xl bg-gradient-to-br from-cyan-400 to-blue-600 p-2.5 shadow-[0_0_30px_rgba(6,182,212,0.3)]"><Droplets size={28} className="text-black" /></div>
          <div><h1 className="text-xl font-black tracking-widest text-white">AQUAGUARD</h1><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-500 opacity-80">Ultra-Advanced AI</p></div>
        </div>
        <nav className="flex-1 space-y-1">
          {tabs.map(t => <SidebarLink key={t.id} active={activeTab === t.id} onClick={() => setActiveTab(t.id)} icon={t.icon} label={t.id} badge={t.badge} />)}
        </nav>
        <button onClick={onLogout} className="mt-auto flex items-center gap-4 rounded-2xl bg-white/5 p-4 text-slate-500 transition-all hover:text-white">
          <LogOut size={20} /><span className="text-sm font-bold tracking-wide">Sign Out</span>
        </button>
      </MotionAside>

      <main className="relative flex-1 overflow-y-auto px-12 py-10">
        <div className="absolute right-0 top-0 -z-10 h-[600px] w-[600px] rounded-full bg-cyan-500/5 blur-[150px]" />

        <header className="mb-12 flex items-end justify-between">
          <MotionDiv initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <h2 className="mb-2 text-5xl font-black italic tracking-tighter text-white">Command Center</h2>
            <div className="flex items-center gap-3">
              <span className={`h-2 w-2 animate-pulse rounded-full ${isSimulating ? 'bg-emerald-500 shadow-[0_0_10px_#10b981]' : 'bg-slate-600'}`} />
              <p className="text-xs font-black uppercase tracking-[0.3em] text-slate-500">{isSimulating ? 'LIVE' : 'IDLE'} / {activeTab}</p>
              {stats.risk_score > 0 && <span className={`ml-2 rounded-full px-2 py-0.5 text-[9px] font-black ${stats.risk_score > 50 ? 'bg-rose-500/20 text-rose-400' : 'bg-emerald-500/20 text-emerald-400'}`}>RISK {stats.risk_score}%</span>}
            </div>
          </MotionDiv>
          <div className="flex gap-4">
            <button onClick={exportCSV} className="premium-card flex items-center gap-3 px-6 py-3 text-xs font-black uppercase tracking-widest hover:bg-white/5 active:scale-95">
              <Download size={16} className="text-cyan-400" /> Export
            </button>
            <button onClick={toggleSimulation} className={`rounded-2xl px-10 py-3 text-xs font-black uppercase tracking-[0.2em] shadow-2xl transition-all duration-500 ${isSimulating ? 'bg-rose-500 text-white shadow-rose-500/30' : 'bg-white text-black shadow-white/10 hover:shadow-white/20'}`}>
              {isSimulating ? 'Stop Monitoring' : 'Start AI Node'}
            </button>
          </div>
        </header>

        {/* NEURAL HUB */}
        {activeTab === 'Neural Hub' && (<>
          <motion.div variants={containerVariants} initial="hidden" animate="visible" className="mb-10 grid grid-cols-4 gap-6">
            <StatCard icon={<Activity size={24} />} label="Flow Profile" value={stats.flow} unit="LPM" color="text-cyan-400" bg="bg-cyan-500/10" />
            <StatCard icon={<Gauge size={24} />} label="Bar Pressure" value={stats.pressure} unit="PSI" color="text-violet-400" bg="bg-violet-500/10" />
            <StatCard icon={<Thermometer size={24} />} label="Core Temp" value={stats.temp} unit="°C" color="text-emerald-400" bg="bg-emerald-500/10" />
            <MotionDiv variants={itemVariants} className={`premium-card flex flex-col justify-between p-8 ${stats.status !== 'Normal' ? 'leak-bg border-rose-500/50' : 'bg-white/[0.01]'}`}>
              <div className="mb-6 flex items-start justify-between">
                <div className={`rounded-2xl p-3 ${stats.status === 'Normal' ? 'bg-white/5 text-slate-400' : 'bg-rose-500/20 text-rose-400'}`}><ShieldAlert size={24} /></div>
                <div className={`rounded-full px-3 py-1 text-[9px] font-black uppercase tracking-[0.2em] ${stats.status === 'Normal' ? 'bg-white/10 text-slate-500' : 'bg-rose-500 text-white shadow-lg'}`}>{stats.status === 'Normal' ? 'Stable' : 'ALARM'}</div>
              </div>
              <div><p className="mb-2 text-[10px] font-black uppercase tracking-[0.3em] text-slate-500">Neural Status</p><h3 className={`text-3xl font-black tracking-tight ${stats.status !== 'Normal' ? 'text-rose-400' : 'text-white'}`}>{stats.status}</h3></div>
            </MotionDiv>
          </motion.div>
          <div className="grid grid-cols-3 gap-8">
            <MotionDiv initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.4 }} className="premium-card col-span-2 bg-white/[0.01] p-10">
              <div className="mb-10 flex items-center justify-between">
                <div><h3 className="mb-1 text-2xl font-black tracking-tight text-white">Live Waveform</h3><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">Sensor throughput / Real-time</p></div>
                <div className="flex gap-6"><LegendItem color="bg-cyan-500" label="FLOW" /><LegendItem color="bg-violet-500" label="PRESSURE" /></div>
              </div>
              <div className="h-[350px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={liveData}>
                    <defs><linearGradient id="gradientAqua" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#22d3ee" stopOpacity={0.2} /><stop offset="100%" stopColor="#22d3ee" stopOpacity={0} /></linearGradient></defs>
                    <CartesianGrid strokeDasharray="5 5" stroke="#ffffff03" vertical={false} />
                    <XAxis dataKey="time" hide /><YAxis stroke="#475569" fontSize={10} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ backgroundColor: '#050505', border: '1px solid #ffffff10', borderRadius: '16px', fontWeight: 'bold' }} />
                    <Area type="monotone" dataKey="flow" stroke="#22d3ee" strokeWidth={4} fill="url(#gradientAqua)" />
                    <Area type="monotone" dataKey="pressure" stroke="#8b5cf6" strokeWidth={4} fill="transparent" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </MotionDiv>
            <MotionDiv initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5 }} className="premium-card flex flex-col space-y-6 bg-white/[0.02] p-10">
              <h3 className="flex items-center gap-3 text-xl font-black italic text-white"><Brain className="text-cyan-400" size={24} /> AI INSIGHTS</h3>
              <InsightBlock label="RISK SCORE" value={`${stats.risk_score || 0}%`} color={stats.risk_score > 50 ? 'rose' : 'emerald'} />
              <InsightBlock label="CATEGORY" value={stats.category || 'Normal'} color="cyan" />
              {weather && <WeatherWidget weather={weather} />}
              {financialImpact > 0 && (
                <div className="rounded-2xl border border-rose-500/20 bg-rose-500/5 p-4">
                  <p className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-500 mb-1">Session Loss</p>
                  <p className="text-xl font-black text-rose-400">₹{financialImpact}</p>
                </div>
              )}
            </MotionDiv>
          </div>
        </>)}

        {/* TRACKING */}
        {activeTab === 'Tracking' && <TrackingTab stats={stats} liveData={liveData} totalLoss={totalLoss} financialImpact={financialImpact} weather={weather} activeZone={activeZone} forecast={forecast} />}

        {/* HEALTH HUB */}
        {activeTab === 'Health Hub' && <HealthHubTab />}

        {/* STRESS TEST */}
        {activeTab === 'Stress Test' && <StressTestTab />}

        {/* DEVICE GRID */}
        {activeTab === 'Device Grid' && (
          <div className="grid grid-cols-3 gap-6">
            {[
              { name: 'Sensor P-Alpha', status: 'Healthy', isActive: true, battery: 92 },
              { name: 'Sensor J-Beta', status: 'Critical', isAlarm: true, battery: 45 },
              { name: 'Outlet-4', status: 'Healthy', isActive: true, battery: 88 },
              { name: 'Pump-Main', status: 'Offline', battery: 100 },
              { name: 'Valve-7', status: 'Healthy', isActive: true, battery: 71 },
              { name: 'Intake-Primary', status: 'Healthy', isActive: true, battery: 96 },
              { name: 'FlowMeter-9', status: 'Healthy', isActive: true, battery: 63 },
              { name: 'PressureReg-2', status: 'Warning', battery: 34 },
              { name: 'TempSensor-C', status: 'Healthy', isActive: true, battery: 82 },
            ].map((d, i) => <NodeItem key={i} {...d} subtitle={`Battery: ${d.battery}%`} />)}
          </div>
        )}

        {/* AUDIT LOGS */}
        {activeTab === 'Audit Logs' && (
          <div className="premium-card bg-white/[0.01] p-8">
            <div className="max-h-[600px] overflow-y-auto pr-4">
              <table className="w-full text-left text-sm text-slate-400">
                <thead className="border-b border-white/5 text-xs font-black uppercase tracking-widest text-slate-500 sticky top-0 bg-[#050505]">
                  <tr><th className="pb-4 pt-2">Timestamp</th><th className="pb-4 pt-2">Flow (LPM)</th><th className="pb-4 pt-2">Pressure (PSI)</th><th className="pb-4 pt-2">Temp (°C)</th><th className="pb-4 pt-2">Status</th></tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {logs.map((log, i) => (
                    <tr key={i} className="hover:bg-white/[0.02]">
                      <td className="py-4">{new Date(log.timestamp).toLocaleString()}</td><td className="py-4">{log.flow}</td><td className="py-4">{log.pressure}</td><td className="py-4">{log.temp}</td>
                      <td className="py-4"><span className={`rounded-md px-2 py-1 text-[10px] font-black uppercase ${log.status === 'Normal' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'}`}>{log.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* CONFIGURATION */}
        {activeTab === 'Configuration' && (
          <div className="premium-card bg-white/[0.01] p-8 space-y-8 max-w-2xl">
            <div><h3 className="text-xl font-bold text-white mb-6">System Thresholds</h3>
              <div className="space-y-4">
                <div><label className="text-xs text-slate-500 uppercase tracking-widest block mb-2">Max Pressure (PSI)</label><input type="number" defaultValue={80} className="w-full bg-[#0a0a0a] border border-white/10 rounded-lg py-3 px-4 focus:outline-none focus:border-cyan-500 text-white" /></div>
                <div><label className="text-xs text-slate-500 uppercase tracking-widest block mb-2">Min Flow Rate (LPM)</label><input type="number" defaultValue={10} className="w-full bg-[#0a0a0a] border border-white/10 rounded-lg py-3 px-4 focus:outline-none focus:border-cyan-500 text-white" /></div>
              </div>
            </div>
            <div><h3 className="text-xl font-bold text-white mb-6">Notifications</h3>
              <label className="flex items-center gap-3 text-slate-300 cursor-pointer"><input type="checkbox" defaultChecked className="w-5 h-5 rounded border-white/10 bg-[#0a0a0a] checked:bg-cyan-500 focus:ring-cyan-500" /><span>Enable Desktop Alerts</span></label>
              <label className="flex items-center gap-3 text-slate-300 mt-4 cursor-pointer"><input type="checkbox" defaultChecked className="w-5 h-5 rounded border-white/10 bg-[#0a0a0a] checked:bg-cyan-500 focus:ring-cyan-500" /><span>Send SMS on Critical Leak</span></label>
            </div>
            <button className="bg-cyan-500 text-black font-bold uppercase tracking-widest text-xs px-8 py-4 rounded-xl mt-4 hover:bg-cyan-400 transition-colors w-full">Save Configuration</button>
          </div>
        )}
      </main>
    </div>
  );
};

export default Dashboard;

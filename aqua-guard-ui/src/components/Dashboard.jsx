import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  Brain,
  Download,
  Droplets,
  Gauge,
  History,
  LayoutDashboard,
  LogOut,
  Monitor,
  Settings,
  ShieldAlert,
  Thermometer,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { WS_URL, getLogs } from '../services/api';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

const itemVariants = {
  hidden: { y: 20, opacity: 0 },
  visible: { y: 0, opacity: 1 },
};

const insightColors = {
  cyan: 'bg-cyan-500 text-cyan-500',
  emerald: 'bg-emerald-500 text-emerald-500',
};

const MotionAside = motion.aside;
const MotionDiv = motion.div;

const Dashboard = ({ onLogout }) => {
  const [liveData, setLiveData] = useState([]);
  const [stats, setStats] = useState({ flow: 0, pressure: 0, temp: 0, status: 'Normal' });
  const [logs, setLogs] = useState([]);
  const [isSimulating, setIsSimulating] = useState(false);
  const ws = useRef(null);

  useEffect(() => {
    let cancelled = false;

    getLogs()
      .then((res) => {
        if (!cancelled) {
          setLogs(res.data);
        }
      })
      .catch((error) => {
        console.error(error);
      });

    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {});
    }

    return () => {
      cancelled = true;
      ws.current?.close();
    };
  }, []);

  const toggleSimulation = () => {
    if (isSimulating) {
      ws.current?.close();
      setIsSimulating(false);
      return;
    }

    const token = localStorage.getItem('aqua_token');
    if (!token) {
      onLogout();
      return;
    }

    ws.current = new WebSocket(WS_URL(token));
    ws.current.onmessage = (event) => {
      const data = JSON.parse(event.data);
      setStats({
        flow: data.flow_rate,
        pressure: data.pressure,
        temp: data.temperature,
        status: data.status,
      });
      setLiveData((prev) => [
        ...prev,
        { time: data.timestamp, flow: data.flow_rate, pressure: data.pressure },
      ].slice(-30));

      if (
        data.status === 'Leak Detected' &&
        'Notification' in window &&
        Notification.permission === 'granted'
      ) {
        new Notification('Leak Detected', {
          body: 'Critical anomaly detected. Check the dashboard.',
        });
      }
    };
    ws.current.onclose = () => setIsSimulating(false);
    ws.current.onerror = () => setIsSimulating(false);
    setIsSimulating(true);
  };

  const exportCSV = () => {
    const csvContent = `data:text/csv;charset=utf-8,Timestamp,Flow,Pressure,Status\n${logs
      .map((entry) => `${entry.timestamp},${entry.flow},${entry.pressure},${entry.status}`)
      .join('\n')}`;
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', 'aquaguard_audit.csv');
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  return (
    <div className="flex h-screen overflow-hidden bg-[#050505] font-sans text-slate-200">
      <MotionAside
        initial={{ x: -50 }}
        animate={{ x: 0 }}
        className="relative z-10 flex w-80 flex-col border-r border-white/5 bg-white/[0.01] p-8 backdrop-blur-3xl"
      >
        <div className="mb-12 flex items-center gap-4">
          <div className="rounded-2xl bg-gradient-to-br from-cyan-400 to-blue-600 p-2.5 shadow-[0_0_30px_rgba(6,182,212,0.3)]">
            <Droplets size={28} className="text-black" />
          </div>
          <div>
            <h1 className="text-xl font-black tracking-widest text-white">AQUAGUARD</h1>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-500 opacity-80">
              Industrial SaaS
            </p>
          </div>
        </div>

        <nav className="flex-1 space-y-1">
          <SidebarLink active icon={<LayoutDashboard size={20} />} label="Neural Hub" />
          <SidebarLink icon={<Monitor size={20} />} label="Device Grid" />
          <SidebarLink icon={<History size={20} />} label="Audit Logs" />
          <SidebarLink icon={<Settings size={20} />} label="Configuration" />
        </nav>

        <button
          onClick={onLogout}
          className="mt-auto flex items-center gap-4 rounded-2xl bg-white/5 p-4 text-slate-500 transition-all hover:text-white"
        >
          <LogOut size={20} />
          <span className="text-sm font-bold tracking-wide">Sign Out</span>
        </button>
      </MotionAside>

      <main className="relative flex-1 overflow-y-auto px-12 py-10">
        <div className="absolute right-0 top-0 -z-10 h-[600px] w-[600px] rounded-full bg-cyan-500/5 blur-[150px]" />

        <header className="mb-12 flex items-end justify-between">
          <MotionDiv initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <h2 className="mb-2 text-5xl font-black italic tracking-tighter text-white">
              Command Center
            </h2>
            <div className="flex items-center gap-3">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500 shadow-[0_0_10px_#10b981]" />
              <p className="text-xs font-black uppercase tracking-[0.3em] text-slate-500">
                Live Feed / Sector 7G
              </p>
            </div>
          </MotionDiv>

          <div className="flex gap-4">
            <button
              onClick={exportCSV}
              className="premium-card flex items-center gap-3 px-6 py-3 text-xs font-black uppercase tracking-widest hover:bg-white/5 active:scale-95"
            >
              <Download size={16} className="text-cyan-400" />
              Export
            </button>
            <button
              onClick={toggleSimulation}
              className={`rounded-2xl px-10 py-3 text-xs font-black uppercase tracking-[0.2em] shadow-2xl transition-all duration-500 ${
                isSimulating
                  ? 'bg-rose-500 text-white shadow-rose-500/30'
                  : 'bg-white text-black shadow-white/10 hover:shadow-white/20'
              }`}
            >
              {isSimulating ? 'Stop Monitoring' : 'Start AI Node'}
            </button>
          </div>
        </header>

        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="mb-10 grid grid-cols-4 gap-6"
        >
          <StatCard
            icon={<Activity size={24} />}
            label="Flow Profile"
            value={stats.flow}
            unit="LPM"
            color="text-cyan-400"
            bg="bg-cyan-500/10"
          />
          <StatCard
            icon={<Gauge size={24} />}
            label="Bar Pressure"
            value={stats.pressure}
            unit="PSI"
            color="text-violet-400"
            bg="bg-violet-500/10"
          />
          <StatCard
            icon={<Thermometer size={24} />}
            label="Core Temp"
            value={stats.temp}
            unit="deg C"
            color="text-emerald-400"
            bg="bg-emerald-500/10"
          />

          <MotionDiv
            variants={itemVariants}
            className={`premium-card flex flex-col justify-between p-8 ${
              stats.status !== 'Normal'
                ? 'leak-bg border-rose-500/50 shadow-[0_0_40px_rgba(244,63,94,0.1)]'
                : 'bg-white/[0.01]'
            }`}
          >
            <div className="mb-6 flex items-start justify-between">
              <div
                className={`rounded-2xl p-3 ${
                  stats.status === 'Normal'
                    ? 'bg-white/5 text-slate-400'
                    : 'bg-rose-500/20 text-rose-400'
                }`}
              >
                <ShieldAlert size={24} />
              </div>
              <div
                className={`rounded-full px-3 py-1 text-[9px] font-black uppercase tracking-[0.2em] ${
                  stats.status === 'Normal'
                    ? 'bg-white/10 text-slate-500'
                    : 'bg-rose-500 text-white shadow-lg'
                }`}
              >
                {stats.status === 'Normal' ? 'Stable' : 'ALARM'}
              </div>
            </div>
            <div>
              <p className="mb-2 text-[10px] font-black uppercase tracking-[0.3em] text-slate-500">
                Neural Status
              </p>
              <h3
                className={`text-3xl font-black tracking-tight ${
                  stats.status !== 'Normal' ? 'text-rose-400' : 'text-white'
                }`}
              >
                {stats.status}
              </h3>
            </div>
          </MotionDiv>
        </motion.div>

        <div className="grid grid-cols-3 gap-8">
          <MotionDiv
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.4 }}
            className="premium-card col-span-2 bg-white/[0.01] p-10"
          >
            <div className="mb-10 flex items-center justify-between">
              <div>
                <h3 className="mb-1 text-2xl font-black tracking-tight text-white">Live Waveform</h3>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">
                  Sensor throughput / Real-time
                </p>
              </div>
              <div className="flex gap-6">
                <LegendItem color="bg-cyan-500" label="FLOW" />
                <LegendItem color="bg-violet-500" label="PRESSURE" />
              </div>
            </div>
            <div className="h-[350px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={liveData}>
                  <defs>
                    <linearGradient id="gradientAqua" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.2} />
                      <stop offset="100%" stopColor="#22d3ee" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="5 5" stroke="#ffffff03" vertical={false} />
                  <XAxis dataKey="time" hide />
                  <YAxis stroke="#475569" fontSize={10} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#050505',
                      border: '1px solid #ffffff10',
                      borderRadius: '16px',
                      fontWeight: 'bold',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="flow"
                    stroke="#22d3ee"
                    strokeWidth={4}
                    fill="url(#gradientAqua)"
                  />
                  <Area
                    type="monotone"
                    dataKey="pressure"
                    stroke="#8b5cf6"
                    strokeWidth={4}
                    fill="transparent"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </MotionDiv>

          <MotionDiv
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.5 }}
            className="premium-card flex flex-col space-y-8 bg-white/[0.02] p-10"
          >
            <h3 className="flex items-center gap-3 text-xl font-black italic text-white">
              <Brain className="text-cyan-400" size={24} /> AI INSIGHTS
            </h3>
            <div className="flex-1 space-y-6">
              <InsightBlock label="ANOMALY SCORE" value="0.04" color="cyan" />
              <InsightBlock label="CONFIDENCE" value="99.2%" color="emerald" />
              <div className="mt-12">
                <p className="mb-6 text-[10px] font-black uppercase tracking-[0.3em] text-slate-500">
                  Device Network
                </p>
                <div className="space-y-4">
                  <NodeItem name="P-Alpha" status="Healthy" isActive />
                  <NodeItem name="J-Beta" status="Critical" isAlarm />
                  <NodeItem name="Outlet-4" status="Healthy" isActive />
                </div>
              </div>
            </div>
          </MotionDiv>
        </div>
      </main>
    </div>
  );
};

const StatCard = ({ icon, label, value, unit, color, bg }) => (
  <MotionDiv variants={itemVariants} className="premium-card bg-white/[0.01] p-8 hover:bg-white/[0.03]">
    <div className={`${bg} ${color} mb-6 w-fit rounded-2xl p-4 shadow-xl`}>
      {icon}
    </div>
    <div>
      <p className="mb-2 text-[10px] font-black uppercase tracking-[0.3em] text-slate-500">{label}</p>
      <div className="flex items-baseline gap-2">
        <h3 className="text-4xl font-black tracking-tighter text-white">{value}</h3>
        <span className="text-xs font-bold uppercase tracking-widest text-slate-600">{unit}</span>
      </div>
    </div>
  </MotionDiv>
);

const SidebarLink = ({ icon, label, active }) => (
  <button
    className={`flex w-full items-center gap-4 rounded-2xl p-4 transition-all ${
      active ? 'bg-cyan-500/10 text-cyan-400' : 'text-slate-500 hover:bg-white/5 hover:text-white'
    }`}
  >
    {icon}
    <span className="text-[11px] font-black uppercase tracking-[0.2em]">{label}</span>
  </button>
);

const LegendItem = ({ color, label }) => (
  <div className="flex items-center gap-2">
    <div className={`h-2 w-2 rounded-full ${color}`} />
    <span className="text-[10px] font-black tracking-widest text-slate-500">{label}</span>
  </div>
);

const InsightBlock = ({ label, value, color }) => (
  <div className="rounded-3xl border border-white/5 bg-white/5 p-6">
    <label className="mb-3 block text-[9px] font-black uppercase tracking-[0.3em] text-slate-500">
      {label}
    </label>
    <div className="flex items-center justify-between">
      <span className="text-3xl font-black tracking-tighter text-white">{value}</span>
      <div
        className={`h-2 w-2 rounded-full shadow-[0_0_10px_currentColor] ${
          insightColors[color] ?? insightColors.cyan
        }`}
      />
    </div>
  </div>
);

const NodeItem = ({ name, status, isActive, isAlarm }) => (
  <div className="flex items-center justify-between rounded-2xl border border-white/5 bg-white/5 p-4">
    <span className="text-xs font-bold text-slate-400">{name}</span>
    <span
      className={`rounded-md px-2 py-1 text-[9px] font-black uppercase ${
        isActive
          ? 'bg-emerald-500/10 text-emerald-400'
          : isAlarm
            ? 'bg-rose-500/10 text-rose-400'
            : 'bg-white/5 text-slate-500'
      }`}
    >
      {status}
    </span>
  </div>
);

export default Dashboard;

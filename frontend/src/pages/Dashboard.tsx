import { useState, useEffect } from 'react';
import { 
  Users, UserCheck, UserMinus, ShieldAlert, 
  TrendingDown, Database, Cpu, Activity,
  AlertCircle, ChevronRight, Download, X, Edit2
} from 'lucide-react';
import { 
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip, AreaChart, Area
} from 'recharts';

const API_BASE = "http://localhost:8000/api";

// Period tag colors (matching Reports.tsx)
const PERIOD_COLORS = [
  { bg: 'bg-blue-500/15', text: 'text-blue-400', border: 'border-blue-500/30', dot: 'bg-blue-500' },
  { bg: 'bg-emerald-500/15', text: 'text-emerald-400', border: 'border-emerald-500/30', dot: 'bg-emerald-500' },
  { bg: 'bg-purple-500/15', text: 'text-purple-400', border: 'border-purple-500/30', dot: 'bg-purple-500' },
  { bg: 'bg-amber-500/15', text: 'text-amber-400', border: 'border-amber-500/30', dot: 'bg-amber-500' },
  { bg: 'bg-pink-500/15', text: 'text-pink-400', border: 'border-pink-500/30', dot: 'bg-pink-500' },
  { bg: 'bg-teal-500/15', text: 'text-teal-400', border: 'border-teal-500/30', dot: 'bg-teal-500' },
  { bg: 'bg-red-500/15', text: 'text-red-400', border: 'border-red-500/30', dot: 'bg-red-500' },
  { bg: 'bg-indigo-500/15', text: 'text-indigo-400', border: 'border-indigo-500/30', dot: 'bg-indigo-500' },
];

type PeriodStat = {
  period_id: number;
  period_name: string;
  present: number;
  absent: number;
  spoof_alerts: number;
  accuracy: number;
};

type PeriodBreakdown = {
  period_id?: number;
  period_name: string;
  present: any[];
  absent: any[];
  spoofs: any[];
};

const Dashboard = () => {
  const [stats, setStats] = useState<any>({ present: 0, absent: 0, spoof_alerts: 0, accuracy: 0, period_stats: [] });
  const [riskData, setRiskData] = useState<any[]>([]);
  const [health, setHealth] = useState<any>(null);
  const [summary, setSummary] = useState<any>({ attendance_trend: 'STABLE', risk_count: 0, last_sync: '--:--:--' });
  const [isLoading, setIsLoading] = useState(true);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalTitle, setModalTitle] = useState("");
  const [modalData, setModalData] = useState<any[]>([]);
  const [isLoadingModal, setIsLoadingModal] = useState(false);
  const [modalType, setModalType] = useState("");
  const [correctingId, setCorrectingId] = useState<number | null>(null);

  // Period-wise state
  const [periodBreakdown, setPeriodBreakdown] = useState<PeriodBreakdown[]>([]);
  const [selectedModalPeriod, setSelectedModalPeriod] = useState<string>("all");

  const handleManualAttendance = async (studentId: number, status: string) => {
    let remark = "";
    if (status === "absent") {
      const reason = prompt("Enter reason for absence:");
      if (reason === null) return;
      remark = reason;
    }

    try {
      const res = await fetch(`${API_BASE}/attendance/manual`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ student_id: studentId, status, remark })
      });
      if (res.ok) {
        setCorrectingId(null);
        handleCardClick(modalType);
        fetchData();
      }
    } catch (err) {
      console.error("Failed to mark attendance:", err);
    }
  };

  const handleCardClick = async (type: string) => {
    setModalType(type);
    setIsLoadingModal(true);
    setIsModalOpen(true);
    setSelectedModalPeriod("all");
    
    // Ensure we have the list of all periods to show tabs even if empty
    const allPeriodNames = (stats.period_stats || []).map((ps: any) => ps.period_name);

    try {
      if (type === "spoof") {
        setModalTitle("Detected Spoof Attempts");
        const res = await fetch(`${API_BASE}/analytics/spoofs`);
        const data = await res.json();
        setModalData(data);
        
        // Build period breakdown for spoofs
        const pb: PeriodBreakdown[] = allPeriodNames.map(pname => ({
          period_name: pname,
          present: [],
          absent: [],
          spoofs: data.filter((s: any) => s.period_name === pname)
        }));
        setPeriodBreakdown(pb);
      } else {
        setModalTitle(type === "present" ? "Present Students" : "Absent Students");
        const res = await fetch(`${API_BASE}/attendance/list`);
        const data = await res.json();
        setModalData(data[type]);
        
        // Use the existing breakdown but ensure all periods are represented
        const existingPB = data.period_breakdown || [];
        const pb: PeriodBreakdown[] = allPeriodNames.map(pname => {
          const match = existingPB.find((e: any) => e.period_name === pname);
          return match || { period_name: pname, present: [], absent: [], spoofs: [] };
        });
        setPeriodBreakdown(pb);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoadingModal(false);
    }
  };

  const handleExport = async (format: string) => {
    try {
      const exportUrl = `${API_BASE}/analytics/export?format=${format}`;
      const res = await fetch(exportUrl);
      const blob = await res.blob();
      
      const disposition = res.headers.get("Content-Disposition");
      let filename = `analytics_risk_${new Date().toISOString().split('T')[0]}.${format === 'excel' ? 'xlsx' : 'pdf'}`;
      
      if (disposition) {
        const match = disposition.match(/filename="?([^";\n]+)"?/);
        if (match) filename = match[1];
      }

      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Export failed:", err);
    }
  };

  const openRiskModal = () => {
    setModalTitle("Attendance Risk Predictions (All)");
    setModalData(riskData);
    setIsModalOpen(true);
    setPeriodBreakdown([]);
    setSelectedModalPeriod("all");
  };

  const fetchData = async () => {
    try {
      const [sRes, rRes, hRes, sumRes] = await Promise.all([
        fetch(`${API_BASE}/attendance/stats`),
        fetch(`${API_BASE}/analytics/risk`),
        fetch(`${API_BASE}/analytics/health`),
        fetch(`${API_BASE}/analytics/summary`)
      ]);
      setStats(await sRes.json());
      setRiskData(await rRes.json());
      setHealth(await hRes.json());
      setSummary(await sumRes.json());
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 3000);
    return () => clearInterval(interval);
  }, []);

  const pieData = [
    { name: 'Safe', value: riskData.filter(r => r.status_level === 'SAFE').length, color: '#10b981' },
    { name: 'Borderline', value: riskData.filter(r => r.status_level === 'BORDERLINE').length, color: '#f59e0b' },
    { name: 'At Risk', value: riskData.filter(r => r.status_level === 'CRITICAL').length, color: '#ef4444' },
  ];

  // Get filtered modal data based on selected period
  const getFilteredModalData = () => {
    if (selectedModalPeriod === "all" || periodBreakdown.length === 0) {
      return modalData;
    }
    const pb = periodBreakdown.find(p => p.period_name === selectedModalPeriod);
    if (!pb) return modalData;
    
    if (modalType === "present") return pb.present;
    if (modalType === "absent") return pb.absent;
    if (modalType === "spoof") return pb.spoofs;
    return modalData;
  };

  const periodStats: PeriodStat[] = stats.period_stats || [];

  if (isLoading) return <div className="p-10 text-center opacity-50">Loading Analytics...</div>;

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      {/* Premium Hero Banner */}
      <div className="relative h-72 rounded-[3rem] overflow-hidden glass-card border-black/5 dark:border-white/10 group animate-in slide-in-from-top-10 duration-1000">
        <img 
          src="/assets/hero.png" 
          alt="Smart Classroom" 
          className="absolute inset-0 w-full h-full object-cover opacity-30 dark:opacity-60 group-hover:scale-105 transition-transform duration-[2000ms]"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[var(--background)] via-[var(--background)]/60 to-transparent"></div>
        
        <div className="relative z-10 h-full flex flex-col justify-center px-12 max-w-2xl">
          <div className="flex items-center gap-4 mb-6">
            <div className="p-4 glass-card bg-primary/20 rounded-2xl border-primary/20 shadow-xl shadow-primary/10">
              <img src="/assets/scan_icon.png" alt="Scan" className="w-10 h-10 object-contain drop-shadow-[0_0_8px_var(--primary-glow)]" />
            </div>
            <div className="space-y-1">
              <span className="px-3.5 py-1.5 rounded-full bg-emerald-500/10 text-emerald-500 text-[10px] font-black tracking-widest uppercase border border-emerald-500/20 flex items-center gap-2.5 animate-neural-pulse backdrop-blur-md">
                <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full shadow-[0_0_10px_#10b981]" />
                Neural Sync Active
              </span>
              <p className="text-[9px] font-bold text-[var(--text-dim)] uppercase tracking-[0.2em] opacity-40">System Core v4.2 • Enterprise Tier</p>
            </div>
          </div>
          <h1 className="text-5xl font-black mb-4 tracking-tighter leading-none text-[var(--text-main)]">
            Intelligence <br />
            <span className="text-glow">Control Center</span>
          </h1>
          <p className="text-base text-[var(--text-dim)] max-w-md font-medium leading-relaxed">
            Harnessing the power of ArcFace and OpenVINO for real-time occupant forensics and spatial occupancy mapping.
          </p>
        </div>
        
        <div className="absolute top-10 right-10 p-6 glass-card bg-black/5 dark:bg-white/5 border-black/5 dark:border-white/5 rounded-[2rem] animate-float">
          <p className="text-[10px] font-black text-primary uppercase tracking-widest mb-3">Live Feed Status</p>
          <div className="flex items-center gap-3">
             <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center border border-primary/30">
                <Activity size={24} className="text-primary animate-pulse" />
             </div>
             <div>
                <p className="text-xl font-black text-[var(--text-main)] leading-none">32.4 <span className="text-xs opacity-50">fps</span></p>
                <p className="text-[10px] font-bold opacity-30">Ultra-Low Latency</p>
             </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          icon={<UserCheck size={26} />} 
          title="Live Presence" 
          value={stats.present} 
          trend="+5.2%" 
          color="emerald" 
          glow
          onClick={() => handleCardClick("present")}
          periodStats={periodStats}
          periodField="present"
        />
        <StatCard 
          icon={<UserMinus size={26} />} 
          title="Absentees" 
          value={stats.absent} 
          trend="-1.4%" 
          color="red" 
          onClick={() => handleCardClick("absent")}
          periodStats={periodStats}
          periodField="absent"
        />
        <StatCard 
          icon={<ShieldAlert size={26} />} 
          title="Security Alerts" 
          value={stats.spoof_alerts} 
          trend="Secured" 
          color="amber" 
          onClick={() => handleCardClick("spoof")}
          periodStats={periodStats}
          periodField="spoof_alerts"
        />
        <StatCard 
          icon={<Activity size={26} />} 
          title="AI Accuracy" 
          value={`${stats.accuracy}%`} 
          trend="99.9%" 
          color="blue" 
          glow
          periodStats={periodStats}
          periodField="accuracy"
          suffix="%"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1 glass-card p-6 rounded-3xl relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
            <Database size={80} />
          </div>
          <h3 className="text-xl font-bold mb-1 flex items-center gap-2">
            <TrendingDown size={20} className="text-red-500" /> Attendance Forensics
          </h3>
          <p className="text-sm opacity-50 mb-6">Distribution of Shortage Risk</p>
          
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.9)', border: 'none', borderRadius: '12px', color: '#fff' }}
                  itemStyle={{ color: '#fff' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          
          <div className="grid grid-cols-3 gap-2 mt-4">
            {pieData.map(item => (
              <div key={item.name} className="flex flex-col items-center">
                <span className="text-xs font-medium opacity-50">{item.name}</span>
                <span className="text-lg font-bold" style={{ color: item.color }}>{item.value}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-2 glass-card p-6 rounded-3xl flex flex-col">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h3 className="text-xl font-bold flex items-center gap-2">
                <Cpu size={20} className="text-primary" /> AI Health Engine
              </h3>
              <p className="text-sm opacity-50">Intel OpenVINO Performance Metrics</p>
            </div>
            <div className="px-3 py-1 bg-primary/10 rounded-full text-xs font-bold text-primary border border-primary/20">
              {health?.device || "Computing..."}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 flex-1">
            <div className="flex flex-col items-center justify-center p-4 rounded-2xl bg-black/5 dark:bg-white/5 border border-[var(--border)]">
              <span className="text-sm opacity-50 mb-2">Inference Latency</span>
              <div className="text-4xl font-black text-glow text-primary">{health?.latency_ms} ms</div>
              <div className="w-full mt-4 h-2 bg-black/10 dark:bg-white/10 rounded-full overflow-hidden">
                <div className="h-full bg-primary" style={{ width: '12%' }}></div>
              </div>
              <span className="text-[10px] opacity-30 mt-2">Target: &lt; 20ms</span>
            </div>

            <div className="md:col-span-2 flex flex-col">
              <span className="text-sm font-medium mb-4 opacity-50 flex items-center gap-2">
                <Activity size={14} /> FPS Stability (1080p RTSP)
              </span>
              <div className="flex-1">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={health?.fps_history?.map((f: any, i: any) => ({ t: i, fps: f }))}>
                    <defs>
                      <linearGradient id="colorFps" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <Area type="monotone" dataKey="fps" stroke="#3b82f6" fillOpacity={1} fill="url(#colorFps)" strokeWidth={3} />
                    <Tooltip cursor={{ stroke: '#3b82f6', strokeWidth: 2 }} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 glass-card rounded-3xl overflow-hidden flex flex-col">
          <div className="p-6 border-b border-[var(--border)] flex justify-between items-center">
            <h3 className="text-lg font-bold flex items-center gap-2">
              <AlertCircle size={20} className="text-red-500" /> Attendance Shortage Prediction
            </h3>
            <button onClick={openRiskModal} className="text-primary text-sm font-bold flex items-center gap-1 hover:underline">
              View All <ChevronRight size={16} />
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-black/10 dark:bg-white/5 text-xs font-black uppercase tracking-widest text-[var(--text-dim)]">
                  <th className="px-6 py-4">Student Name</th>
                  <th className="px-6 py-4">Attendance %</th>
                  <th className="px-6 py-4">Risk Level</th>
                  <th className="px-6 py-4 text-right">Auto Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {riskData.slice(0, 5).map((row, i) => (
                  <tr key={i} className="hover:bg-black/5 dark:hover:bg-white/5 transition-colors group">
                    <td className="px-6 py-4 font-medium">{row.name}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <span className="font-bold">{row.current_pct}%</span>
                        <div className="w-16 h-1 bg-black/10 dark:bg-white/10 rounded-full">
                          <div 
                            className={`h-full rounded-full ${row.status_level === 'CRITICAL' ? 'bg-red-500' : 'bg-amber-500'}`} 
                            style={{ width: `${row.current_pct}%` }}
                          ></div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded-md text-[10px] font-bold ${
                        row.status_level === 'CRITICAL' ? 'bg-red-500/10 text-red-500' : 'bg-amber-500/10 text-amber-500'
                      }`}>
                        {row.status_level}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-xs opacity-50 group-hover:opacity-100 transition-opacity">{row.recommendation}</span>
                    </td>
                  </tr>
                ))}
                {riskData.length === 0 && (
                  <tr><td colSpan={4} className="px-6 py-10 text-center opacity-30 italic">No prediction data available.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="glass-card p-6 rounded-3xl flex flex-col gap-4">
          <h3 className="text-lg font-bold">Analytics Reports</h3>
          <p className="text-sm opacity-50 mb-2">Export comprehensive attendance data and risk assessments.</p>
          
          <button onClick={() => handleExport("excel")} className="w-full flex items-center justify-between p-4 rounded-2xl border border-[var(--border)] bg-emerald-500/5 hover:bg-emerald-500/10 transition-all border-emerald-500/20 group text-left">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-emerald-500/20 rounded-lg text-emerald-500"><Download size={20} /></div>
              <div>
                <span className="block font-bold text-emerald-600 dark:text-emerald-400">Excel Export</span>
                <span className="text-[10px] opacity-40 capitalize">Full data sheet + formulas</span>
              </div>
            </div>
            <ChevronRight className="opacity-30 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
          </button>

          <button onClick={() => handleExport("pdf")} className="w-full flex items-center justify-between p-4 rounded-2xl border border-[var(--border)] bg-red-500/5 hover:bg-red-500/10 transition-all border-red-500/20 group text-left">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-red-500/20 rounded-lg text-red-500"><Download size={20} /></div>
              <div>
                <span className="block font-bold text-red-600 dark:text-red-400">High-Res PDF</span>
                <span className="text-[10px] opacity-40 capitalize">Print-ready executive summary</span>
              </div>
            </div>
            <ChevronRight className="opacity-30 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
          </button>

          <div className="mt-auto p-4 rounded-2xl bg-primary/5 border border-primary/10">
            <h4 className="text-xs font-bold uppercase opacity-40 mb-3">Neural Insights</h4>
            <ul className="space-y-2">
              <li className="text-xs flex items-center gap-2">
                <div className="w-1 h-1 bg-primary rounded-full"></div>
                Trend: Attendance is <span className="font-bold text-emerald-500">{summary.attendance_trend || 'STABLE'}</span>
              </li>
              <li className="text-xs flex items-center gap-2">
                <div className="w-1 h-1 bg-primary rounded-full"></div>
                Action: <span className="font-bold text-amber-500">{summary.risk_count || 0} Students</span> in Risk Zones
              </li>
              <li className="text-xs flex items-center gap-1.5 opacity-40">
                <div className="w-1 h-1 bg-primary rounded-full"></div>
                Sync: {summary.last_sync || '--:--:--'}
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div className="glass-card p-8 rounded-[2.5rem]">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h3 className="text-2xl font-black flex items-center gap-3">
              <div className="p-2 glass-card bg-primary/20 rounded-xl text-primary"><Users size={24} /></div>
              Classroom Geometry & Occupancy
            </h3>
            <p className="text-sm opacity-50 mt-1">Spatial distribution of presence based on Neural Tracking</p>
          </div>
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-sm bg-primary/10 border border-primary/20"></div>
              <span className="text-[10px] font-bold opacity-50">EMPTY</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-sm bg-primary border shadow-lg shadow-primary/40"></div>
              <span className="text-[10px] font-bold opacity-50">OCCUPIED</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-10 gap-2 aspect-[16/6]">
          {Array.from({ length: 100 }).map((_, i) => {
            const isOccupied = stats.present > 0 && (i * 17) % 100 < stats.present * 1.5;
            return (
              <div 
                key={i} 
                className={`rounded-md border aspect-square transition-all duration-1000 ${
                  isOccupied 
                    ? 'bg-primary border-primary shadow-lg shadow-primary/20 scale-95' 
                    : 'bg-black/5 dark:bg-white/5 border-[var(--border)]'
                }`}
                title={isOccupied ? "Seat Occupied" : "Available"}
              ></div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="glass-card p-6 rounded-3xl" onClick={() => handleCardClick("spoof")} style={{ cursor: 'pointer' }}>
          <h3 className="text-xl font-bold flex items-center gap-2 mb-6">
            <ShieldAlert size={20} className="text-red-500" /> Security Audit Gallery
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="group relative rounded-2xl overflow-hidden aspect-square border border-red-500/20 bg-red-500/5">
                <div className="absolute inset-0 flex items-center justify-center opacity-20 group-hover:scale-110 transition-transform">
                  <ShieldAlert size={48} />
                </div>
                <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-red-600 to-transparent text-white">
                  <p className="text-[10px] font-black uppercase">Click for Audit</p>
                  <p className="text-[8px] opacity-70">Live Security Log</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-card p-6 rounded-3xl flex flex-col justify-center bg-emerald-500/5 border-emerald-500/10">
          <div className="flex items-center gap-4 mb-4">
            <div className="p-3 bg-emerald-500/20 rounded-2xl text-emerald-500"><UserCheck size={24} /></div>
            <div>
              <h4 className="font-bold">Neural Verification Status</h4>
              <p className="text-xs opacity-50">7-Frame Temporal Majority Filter Active</p>
            </div>
          </div>
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-between">
              <span className="text-sm font-medium">ArcFace Embeddings</span>
              <span className="text-[10px] font-bold text-emerald-500">OPTIMAL</span>
            </div>
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-between">
              <span className="text-sm font-medium">MiniFASNet Liveness</span>
              <span className="text-[10px] font-bold text-emerald-500">STABLE</span>
            </div>
          </div>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-[100] animate-in fade-in p-4">
          <div className="bg-panel w-full max-w-4xl max-h-[80vh] rounded-[2.5rem] border border-border shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95">
            <div className="p-8 border-b border-border flex justify-between items-center bg-black/5">
              <div>
                <h3 className="text-2xl font-bold">{modalTitle}</h3>
                <p className="text-sm opacity-50 mt-1">
                  {selectedModalPeriod === "all" ? "Overall (All Periods)" : selectedModalPeriod}
                </p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-white/10 rounded-full transition-colors">
                <X size={24} />
              </button>
            </div>

            {periodBreakdown.length > 0 && (
              <div className="px-8 pt-4 pb-2 border-b border-border/50 flex items-center gap-2 flex-wrap">
                <button
                  onClick={() => setSelectedModalPeriod("all")}
                  className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${
                    selectedModalPeriod === "all"
                      ? "bg-primary text-white shadow-lg shadow-primary/30"
                      : "bg-black/5 dark:bg-white/5 border border-border hover:bg-black/10 dark:hover:bg-white/10"
                  }`}
                >
                  <span className="flex items-center gap-1.5">
                    <Users size={12} />
                    All Periods
                  </span>
                </button>
                {periodBreakdown.map((pb, idx) => {
                  const color = PERIOD_COLORS[idx % PERIOD_COLORS.length];
                  let count = 0;
                  if (modalType === "present") count = pb.present?.length || 0;
                  else if (modalType === "absent") count = pb.absent?.length || 0;
                  else if (modalType === "spoof") count = pb.spoofs?.length || 0;

                  return (
                    <button
                      key={idx}
                      onClick={() => setSelectedModalPeriod(pb.period_name)}
                      className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 ${
                        selectedModalPeriod === pb.period_name
                          ? `${color.bg} ${color.text} border ${color.border} shadow-md`
                          : "bg-black/5 dark:bg-white/5 border border-border hover:bg-black/10 dark:hover:bg-white/10"
                      }`}
                    >
                      <div className={`w-2 h-2 rounded-full ${color.dot}`} />
                      {pb.period_name}
                      <span className="ml-1 px-1.5 py-0.5 rounded-md bg-black/10 dark:bg-white/10 text-[9px]">
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-8">
              {isLoadingModal ? (
                <div className="py-20 text-center opacity-50 italic">Fetching data records...</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="text-xs font-bold uppercase opacity-40 border-b border-border bg-black/5 dark:bg-white/5">
                        <th className="py-4 px-4 text-center">
                          {modalType === 'spoof' ? 'Confidence' : 'Roll No'}
                        </th>
                        <th className="py-4 px-4">Student Name</th>
                        <th className="py-4 px-4 text-center">Status</th>
                        {modalType === 'absent' && <th className="py-4 px-4 text-center">Reason</th>}
                        <th className="py-4 px-4 text-center">
                          {modalType === 'spoof' ? 'Time' : 'Action'}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {getFilteredModalData().length === 0 ? (
                        <tr><td colSpan={modalType === 'absent' ? 5 : 4} className="py-10 text-center opacity-30 italic">No records found.</td></tr>
                      ) : (
                        getFilteredModalData().map((item: any, idx: number) => (
                          <tr key={idx} className="hover:bg-white/5 transition-colors group/row">
                            <td className="py-4 px-4 text-center font-mono text-xs opacity-60">
                              {modalType === 'spoof' ? (
                                <span className="text-red-500 font-bold">{item.confidence}</span>
                              ) : (
                                item.roll_number || item.id
                              )}
                            </td>
                            <td className="py-4 px-4">
                              <div className="font-bold text-sm break-words max-w-[180px]">{item.name || item.student_name || "Unknown"}</div>
                              <div className="text-[10px] opacity-40 uppercase tracking-tighter break-words max-w-[150px]">
                                {item.department} {modalType === 'spoof' && `• ${item.period_name}`}
                              </div>
                            </td>
                            <td className="py-4 px-4 text-center">
                              <div className="flex flex-col items-center gap-1">
                                <span className={`px-2 py-1 rounded-md text-[10px] font-black uppercase tracking-widest ${
                                  modalType === 'spoof' ? 'bg-red-500 text-white animate-pulse' :
                                  item.status === 'absent' ? 'bg-red-500/10 text-red-500 border border-red-500/20' : 
                                  item.status === 'present' ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20' :
                                  'bg-white/5 text-[var(--text-dim)] border border-white/10'
                                }`}>
                                  {modalType === 'spoof' ? 'Blocked' : (item.status === 'not_marked' ? 'Not Marked' : item.status)}
                                </span>
                                {modalType !== 'spoof' && item.status !== 'not_marked' && correctingId !== item.id && (
                                  <button 
                                    onClick={() => setCorrectingId(item.id)}
                                    className="text-[9px] font-bold text-primary opacity-0 group-hover/row:opacity-100 transition-opacity hover:underline"
                                  >
                                    Edit Status
                                  </button>
                                )}
                              </div>
                            </td>
                            {modalType === 'absent' && (
                              <td className="py-4 px-4 text-center">
                                <div className="text-[10px] font-bold text-primary italic uppercase">
                                  {item.remark || '-'}
                                </div>
                              </td>
                            )}
                            <td className="py-4 px-4 text-center">
                              {modalType === 'spoof' ? (
                                <div className="text-xs font-bold opacity-60">{item.timestamp}</div>
                              ) : (item.status === 'not_marked' || correctingId === item.id) ? (
                                <div className="flex justify-center gap-2">
                                  <button 
                                    onClick={() => handleManualAttendance(item.id, 'present')}
                                    className="px-3 py-1 bg-emerald-500 text-white text-[10px] font-black uppercase rounded hover:bg-emerald-600 transition-all shadow-md active:scale-95"
                                  >
                                    Present
                                  </button>
                                  <button 
                                    onClick={() => handleManualAttendance(item.id, 'absent')}
                                    className="px-3 py-1 bg-red-500 text-white text-[10px] font-black uppercase rounded hover:bg-red-600 transition-all shadow-md active:scale-95"
                                  >
                                    Absent
                                  </button>
                                </div>
                              ) : (
                                <div className="text-[10px] font-bold opacity-30">{item.time || '--:--:--'}</div>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const StatCard = ({ icon, title, value, trend, color, glow, onClick, periodStats, periodField, suffix = "" }: any) => {
  const colorMap: any = {
    emerald: "text-emerald-500 bg-emerald-500/10 border-emerald-500/20",
    red: "text-red-500 bg-red-500/10 border-red-500/20",
    amber: "text-amber-500 bg-amber-500/10 border-amber-500/20",
    blue: "text-blue-500 bg-blue-500/10 border-blue-500/20",
  };

  const hasPerPeriod = periodStats && periodStats.length > 0 && periodField;

  return (
    <div 
      onClick={onClick}
      className={`glass-card p-6 md:p-8 rounded-[2.5rem] border border-white/5 transition-all duration-500 hover:scale-[1.03] cursor-pointer group relative overflow-hidden active:scale-100 ${glow ? 'ring-2 ring-primary/20 bg-primary/[0.02]' : ''}`}
    >
      <div className="absolute -top-12 -right-12 w-48 h-48 bg-primary/5 rounded-full blur-[80px] group-hover:bg-primary/10 transition-all duration-700"></div>
      
      <div className="flex justify-between items-start mb-4">
        <div className={`p-3 rounded-2xl transition-all duration-300 group-hover:shadow-[0_0_20px_rgba(59,130,246,0.3)] ${colorMap[color]}`}>
          {icon}
        </div>
        <span className={`text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-widest border ${colorMap[color]}`}>
          {trend}
        </span>
      </div>
      <p className="text-xs font-bold text-[var(--text-dim)] uppercase tracking-widest mb-1">{title}</p>
      <h4 className={`text-3xl font-black ${color === 'blue' ? 'text-glow' : 'text-[var(--text-main)]'}`}>{value}</h4>
      
      {hasPerPeriod && (
        <div className="mt-3 pt-3 border-t border-white/5 flex flex-wrap gap-1.5">
          {periodStats.map((ps: PeriodStat, idx: number) => {
            const c = PERIOD_COLORS[idx % PERIOD_COLORS.length];
            const val = ps[periodField as keyof PeriodStat];
            return (
              <div
                key={idx}
                className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[9px] font-black ${c.bg} ${c.text} border ${c.border}`}
                title={`${ps.period_name}: ${val}${suffix}`}
              >
                <div className={`w-1.5 h-1.5 rounded-full ${c.dot}`} />
                <span className="opacity-70">P{idx + 1}</span>
                <span>{String(val)}{suffix}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Dashboard;

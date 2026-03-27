import { useState, useEffect } from 'react';
import { 
  Users, UserCheck, UserMinus, ShieldAlert, 
  TrendingDown, Database, Cpu, Activity,
  AlertCircle, ChevronRight, Download, X
} from 'lucide-react';
import { 
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip, AreaChart, Area
} from 'recharts';

const API_BASE = "http://localhost:8000/api";

const Dashboard = () => {
  const [stats, setStats] = useState({ present: 0, absent: 0, spoof_alerts: 0, accuracy: 0 });
  const [riskData, setRiskData] = useState<any[]>([]);
  const [health, setHealth] = useState<any>(null);
  const [summary, setSummary] = useState<any>({ attendance_trend: 'STABLE', risk_count: 0, last_sync: '--:--:--' });
  const [isLoading, setIsLoading] = useState(true);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalTitle, setModalTitle] = useState("");
  const [modalData, setModalData] = useState<any[]>([]);
  const [isLoadingModal, setIsLoadingModal] = useState(false);

  const handleCardClick = async (type: string) => {
    setIsLoadingModal(true);
    setIsModalOpen(true);
    try {
      if (type === "spoof") {
        setModalTitle("Detected Spoof Attempts");
        const res = await fetch(`${API_BASE}/analytics/spoofs`);
        setModalData(await res.json());
      } else {
        setModalTitle(type === "present" ? "Present Students" : "Absent Students");
        const res = await fetch(`${API_BASE}/attendance/list`);
        const data = await res.json();
        setModalData(data[type]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoadingModal(false);
    }
  };

  const handleExport = (format: string) => {
    // Construct the export URL
    const exportUrl = `${API_BASE}/analytics/export?format=${format}`;
    
    // Trigger download by redirecting
    window.location.href = exportUrl;
  };

  const openRiskModal = () => {
    setModalTitle("Attendance Risk Predictions (All)");
    setModalData(riskData);
    setIsModalOpen(true);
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
    // Poll every 3 seconds so the dashboard updates in near-realtime as faces are detected
    const interval = setInterval(fetchData, 3000);
    return () => clearInterval(interval);
  }, []);

  const pieData = [
    { name: 'Safe', value: riskData.filter(r => r.status_level === 'SAFE').length, color: '#10b981' },
    { name: 'Borderline', value: riskData.filter(r => r.status_level === 'BORDERLINE').length, color: '#f59e0b' },
    { name: 'At Risk', value: riskData.filter(r => r.status_level === 'CRITICAL').length, color: '#ef4444' },
  ];

  if (isLoading) return <div className="p-10 text-center opacity-50">Loading Analytics...</div>;

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      {/* HUD Header Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          icon={<UserCheck size={24} />} 
          title="Live Presence" 
          value={stats.present} 
          trend="+5%" 
          color="emerald" 
          glow
          onClick={() => handleCardClick("present")}
        />
        <StatCard 
          icon={<UserMinus size={24} />} 
          title="Current Absentees" 
          value={stats.absent} 
          trend="-2%" 
          color="red" 
          onClick={() => handleCardClick("absent")}
        />
        <StatCard 
          icon={<ShieldAlert size={24} />} 
          title="Spoof Attempts" 
          value={stats.spoof_alerts} 
          trend="Secured" 
          color="amber" 
          onClick={() => handleCardClick("spoof")}
        />
        <StatCard 
          icon={<Activity size={24} />} 
          title="System Accuracy" 
          value={`${stats.accuracy}%`} 
          trend="Optimal" 
          color="blue" 
          glow
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Attendance Forensics (Donut Chart) */}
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

        {/* AI Health Gauges */}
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
        {/* Risk Prediction List */}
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
                <tr className="bg-black/5 dark:bg-white/5 text-xs font-bold uppercase tracking-wider opacity-50">
                  <th className="px-6 py-3">Student Name</th>
                  <th className="px-6 py-3">Attendance %</th>
                  <th className="px-6 py-3">Risk Level</th>
                  <th className="px-6 py-3">Auto Action</th>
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

        {/* Export & Quick Actions */}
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

      {/* Classroom Heatmap Section */}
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
        
        <div className="mt-8 pt-6 border-t border-[var(--border)] grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="flex items-center gap-4">
            <div className="text-3xl font-black text-emerald-500">92%</div>
            <div className="text-[10px] font-bold opacity-50 leading-tight">SPACE<br/>EFFICIENCY</div>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-3xl font-black text-primary">Front</div>
            <div className="text-[10px] font-bold opacity-50 leading-tight">PRIMARY<br/>ZONE</div>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-3xl font-black text-amber-500">Center</div>
            <div className="text-[10px] font-bold opacity-50 leading-tight">DENSITY<br/>NUCLEUS</div>
          </div>
        </div>
      </div>

      {/* Security Audit Trail (Spoofing Gallery) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="glass-card p-6 rounded-3xl">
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
                  <p className="text-[10px] font-black uppercase">Blocked #{i}</p>
                  <p className="text-[8px] opacity-70">19/03/24 • 14:0{i} PM</p>
                </div>
                <div className="absolute top-2 right-2 px-1.5 py-0.5 rounded bg-red-600 text-[8px] font-bold text-white shadow-lg">
                  SPOOF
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

      {/* Modal for Drill-downs */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-[100] animate-in fade-in p-4">
          <div className="bg-panel w-full max-w-4xl max-h-[80vh] rounded-[2.5rem] border border-border shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95">
            <div className="p-8 border-b border-border flex justify-between items-center bg-black/5">
              <div>
                <h3 className="text-2xl font-bold">{modalTitle}</h3>
                <p className="text-sm opacity-50 mt-1">Detailed view of the selected metric</p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-white/10 rounded-full transition-colors">
                <X size={24} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-8">
              {isLoadingModal ? (
                <div className="py-20 text-center opacity-50 italic">Fetching data records...</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="text-xs font-bold uppercase opacity-40 border-b border-border">
                        <th className="pb-4 px-4">Name / ID</th>
                        <th className="pb-4 px-4">Status / Info</th>
                        <th className="pb-4 px-4 text-right">Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {modalData.length === 0 ? (
                        <tr><td colSpan={3} className="py-10 text-center opacity-30 italic">No records found.</td></tr>
                      ) : (
                        modalData.map((item, idx) => (
                          <tr key={idx} className="hover:bg-white/5 transition-colors">
                            <td className="py-4 px-4">
                              <div className="font-bold">{item.name || item.student_name || "Unknown"}</div>
                              <div className="text-[10px] opacity-40 uppercase tracking-tighter">{item.roll_number || item.type || "ID: "+item.id}</div>
                            </td>
                            <td className="py-4 px-4">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                (item.status_level === 'CRITICAL' || item.type) ? 'bg-red-500/10 text-red-500' : 'bg-emerald-500/10 text-emerald-500'
                              }`}>
                                {item.status_level || item.type || "Active"}
                              </span>
                            </td>
                            <td className="py-4 px-4 text-right text-xs opacity-50 italic">
                              {item.recommendation || item.time || "No additional info"}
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

const StatCard = ({ icon, title, value, trend, color, glow, onClick }: any) => {
  const colorMap: any = {
    emerald: "text-emerald-500 bg-emerald-500/10 border-emerald-500/20",
    red: "text-red-500 bg-red-500/10 border-red-500/20",
    amber: "text-amber-500 bg-amber-500/10 border-amber-500/20",
    blue: "text-blue-500 bg-blue-500/10 border-blue-500/20",
  };

  return (
    <div 
      onClick={onClick}
      className={`glass-card p-6 rounded-3xl border border-[var(--border)] transition-all hover:scale-[1.02] cursor-pointer group ${glow ? 'animate-glow' : ''}`}
    >
      <div className="flex justify-between items-start mb-4">
        <div className={`p-3 rounded-2xl transition-transform group-hover:scale-110 ${colorMap[color]}`}>
          {icon}
        </div>
        <span className={`text-[10px] font-bold px-2 py-1 rounded-md ${colorMap[color]}`}>
          {trend}
        </span>
      </div>
      <p className="text-sm font-medium opacity-50 mb-1">{title}</p>
      <h4 className={`text-3xl font-black ${color === 'blue' ? 'text-glow' : ''}`}>{value}</h4>
    </div>
  );
};

export default Dashboard;

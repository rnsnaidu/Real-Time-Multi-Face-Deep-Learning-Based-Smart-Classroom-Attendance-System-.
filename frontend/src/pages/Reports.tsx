import { useState, useEffect } from 'react';
import { Download, FileSpreadsheet, FileText, Calendar as CalendarIcon, Clock, AlertCircle, RotateCcw, Users } from 'lucide-react';

const API_BASE = "http://localhost:8000/api";

const Reports = () => {
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [departments, setDepartments] = useState<{ id: number, name: string }[]>([]);
  const [periods, setPeriods] = useState<{ id: number, name: string }[]>([]);
  const [selectedDept, setSelectedDept] = useState('All Departments');
  const [selectedPeriod, setSelectedPeriod] = useState('All Periods');

  const [records, setRecords] = useState<any[]>([]);
  const [hasFiltered, setHasFiltered] = useState(false);
  const [isFiltering, setIsFiltering] = useState(false);
  const [viewMode, setViewMode] = useState<'list' | 'matrix'>('list');

  useEffect(() => {
    fetch(`${API_BASE}/departments`).then(res => res.json()).then(setDepartments);
    fetch(`${API_BASE}/periods`).then(res => res.json()).then(setPeriods);
  }, []);

  const handleFilter = async () => {
    setIsFiltering(true);
    setHasFiltered(true);
    try {
      const res = await fetch(`${API_BASE}/reports/filter?date=${selectedDate}&dept=${selectedDept}&period=${selectedPeriod}`);
      const data = await res.json();
      setRecords(data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsFiltering(false);
    }
  };

  const handleRefresh = () => {
    setSelectedDate(new Date().toISOString().split('T')[0]);
    setSelectedDept('All Departments');
    setSelectedPeriod('All Periods');
    setRecords([]);
    setHasFiltered(false);
  };

  const handleExport = (format: string) => {
    // Construct the export URL with current filters
    const exportUrl = `${API_BASE}/reports/export?format=${format}&date=${selectedDate}&dept=${encodeURIComponent(selectedDept)}&period=${encodeURIComponent(selectedPeriod)}&view_mode=${viewMode}`;

    // Trigger download by redirecting or opening in new tab
    window.location.href = exportUrl;
  };

  const getMatrixData = () => {
    const studentsMap = new Map();
    records.forEach(r => {
      const key = r.roll_number || r.student_name;
      if (!studentsMap.has(key)) {
        studentsMap.set(key, { 
          name: r.student_name, 
          roll: r.roll_number, 
          dept: r.department, 
          image_path: r.image_path,
          periods: {} 
        });
      }
      studentsMap.get(key).periods[r.period_name] = r.status;
    });
    return Array.from(studentsMap.values());
  };

  const getPeriodColor = (index: number) => {
    const colors = [
      'bg-blue-500/10 text-blue-500 border-blue-500/20',
      'bg-emerald-500/10 text-emerald-500 border-emerald-500/20',
      'bg-purple-500/10 text-purple-500 border-purple-500/20',
      'bg-amber-500/10 text-amber-500 border-amber-500/20',
      'bg-rose-500/10 text-rose-500 border-rose-500/20',
      'bg-indigo-500/10 text-indigo-500 border-indigo-500/20',
      'bg-teal-500/10 text-teal-500 border-teal-500/20',
      'bg-cyan-500/10 text-cyan-500 border-cyan-500/20',
    ];
    return colors[index % colors.length];
  };

  const getPeriodRowColor = (index: number) => {
    const colors = [
      'bg-blue-500/[0.03] hover:bg-blue-500/[0.08]',
      'bg-emerald-500/[0.03] hover:bg-emerald-500/[0.08]',
      'bg-purple-500/[0.03] hover:bg-purple-500/[0.08]',
      'bg-amber-500/[0.03] hover:bg-amber-500/[0.08]',
      'bg-rose-500/[0.03] hover:bg-rose-500/[0.08]',
      'bg-indigo-500/[0.03] hover:bg-indigo-500/[0.08]',
      'bg-teal-500/[0.03] hover:bg-teal-500/[0.08]',
      'bg-cyan-500/[0.03] hover:bg-cyan-500/[0.08]',
    ];
    return colors[index % colors.length] || 'hover:bg-black/5 dark:hover:bg-white/5';
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300 pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tighter uppercase text-[var(--text-main)]">Reports & Analytics</h1>
          <div className="flex items-center gap-2 mt-1">
            <div className="w-2 h-2 bg-primary rounded-full animate-pulse shadow-[0_0_8px_var(--primary-glow)]" />
            <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-40">Intelligence Audit Engine</p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <button 
            onClick={() => handleExport('csv')}
            className="px-4 py-2 bg-black/5 dark:bg-white/5 border border-border rounded-xl text-xs font-bold hover:bg-black/10 dark:hover:bg-white/10 transition-all flex items-center gap-2 group"
          >
            <FileSpreadsheet size={16} className="group-hover:text-emerald-500 transition-colors" />
            CSV
          </button>
          <button 
            onClick={() => handleExport('pdf')}
            className="px-4 py-2 bg-primary text-white rounded-xl text-xs font-bold hover:opacity-90 shadow-lg shadow-primary/20 transition-all flex items-center gap-2 group"
          >
            <Download size={16} className="group-hover:translate-y-0.5 transition-transform" />
            Export PDF
          </button>
        </div>
      </div>

      <div className="bg-panel p-6 rounded-2xl border border-border shadow-sm flex flex-col space-y-6 transition-colors duration-300">
        {/* Filters Card Header */}
        <div className="flex items-center gap-2 px-2 border-b border-border pb-4 mb-2">
           <FileText size={18} className="text-primary" />
           <h3 className="text-sm font-black uppercase tracking-widest opacity-60">Analytics Filters</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="space-y-2">
            <label className="text-sm font-medium opacity-70 flex items-center space-x-2">
              <CalendarIcon size={14} /> <span>Select Date</span>
            </label>
            <input
              type="date"
              value={selectedDate}
              onChange={e => setSelectedDate(e.target.value)}
              className="w-full bg-[var(--background)] border border-border rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-primary/50 text-[var(--text-main)] transition-colors"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium opacity-70 flex items-center space-x-2">
              <Clock size={14} /> <span>Select Period</span>
            </label>
            <select
              value={selectedPeriod}
              onChange={e => setSelectedPeriod(e.target.value)}
              className="w-full bg-[var(--background)] border border-border rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-primary/50 text-[var(--text-main)] transition-colors"
            >
              <option>All Periods</option>
              {periods.map(p => <option key={p.id}>{p.name}</option>)}
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium opacity-70">Department</label>
            <select
              value={selectedDept}
              onChange={e => setSelectedDept(e.target.value)}
              className="w-full bg-[var(--background)] border border-border rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-primary/50 text-[var(--text-main)] transition-colors"
            >
              <option>All Departments</option>
              {departments.map(d => <option key={d.id}>{d.name}</option>)}
            </select>
          </div>

          <div className="flex items-end space-x-2">
            <button
              onClick={handleFilter}
              disabled={isFiltering}
              className="flex-1 py-2 bg-primary/10 text-primary font-bold rounded-lg hover:bg-primary/20 transition-all disabled:opacity-50"
            >
              {isFiltering ? "Filtering..." : "Filter Records"}
            </button>
            <button
              onClick={handleRefresh}
              className="p-2 bg-[var(--background)] border border-border rounded-lg hover:bg-black/5 dark:hover:bg-white/5 transition-all active:scale-95"
              title="Reset Filters"
            >
              <RotateCcw size={20} className="text-primary opacity-60" />
            </button>
          </div>
        </div>
      </div>

      {/* Analytics Results Section */}
      <div className="flex-1 glass-card p-6 md:p-8 rounded-[2.5rem] border border-border min-h-[500px]">
        {hasFiltered && records.length > 0 && viewMode === 'matrix' && (
          <div className="flex flex-col space-y-2 pb-2 mt-8">
            <div className="flex items-center gap-2 px-2">
              <div className="w-1.5 h-1.5 bg-primary rounded-full animate-pulse" />
              <h3 className="text-[10px] font-black uppercase tracking-[0.2em] opacity-40">Period Wise Matrix Overview</h3>
            </div>
          </div>
        )}

        {!hasFiltered ? (
          <div className="bg-[var(--background)] p-12 rounded-xl border border-dashed border-[var(--border)] flex flex-col items-center justify-center text-center transition-colors">
            <FileText size={48} className="text-[var(--text-main)] opacity-10 mb-4" />
            <h3 className="text-lg font-medium opacity-70">Report Preview for {selectedDate}</h3>
            <p className="opacity-40 text-sm mt-1 max-w-sm">
              Please click "Filter Records" to fetch the attendance status for the selected options.
            </p>
          </div>
        ) : records.length === 0 ? (
          <div className="bg-red-500/5 p-12 rounded-xl border border-dashed border-red-500/20 flex flex-col items-center justify-center text-center">
            <AlertCircle size={48} className="text-red-500 opacity-20 mb-4" />
            <h3 className="text-lg font-bold text-red-500/70">Records doesn't exists</h3>
            <p className="opacity-40 text-sm mt-1">Try changing the date or filters.</p>
          </div>
        ) : viewMode === 'list' ? (
          <div className="flex flex-col space-y-6">
            <div className="flex justify-center">
              <div className="bg-[var(--background)] p-1 rounded-xl border border-border flex">
                <button onClick={() => setViewMode('list')} className="px-6 py-1.5 rounded-lg text-xs font-bold bg-primary text-white shadow-lg transition-all">Detailed List</button>
                <button onClick={() => setViewMode('matrix')} className="px-6 py-1.5 rounded-lg text-xs font-bold opacity-40 hover:opacity-100 transition-all">Period Matrix</button>
              </div>
            </div>
            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="w-full text-left">
                <thead className="bg-black/5 dark:bg-white/5 border-b border-border">
                  <tr className="text-xs font-bold uppercase opacity-50">
                    <th className="px-6 py-4">Photo</th>
                    <th className="px-6 py-4">Student Name</th>
                    <th className="px-6 py-4">Roll Number</th>
                    <th className="px-6 py-4">Department</th>
                    <th className="px-6 py-4">Period</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {records.map((r) => {
                    const pIdx = periods.findIndex(p => p.name === r.period_name);
                    return (
                      <tr key={r.id} className={`transition-colors group ${getPeriodRowColor(pIdx)}`}>
                        <td className="px-6 py-3">
                          <div className="w-10 h-10 rounded-lg border border-border overflow-hidden bg-black/5 dark:bg-white/5 shadow-sm transition-transform group-hover:scale-105">
                            {r.image_path ? (
                              <img src={`http://localhost:8000/${r.image_path}`} alt={r.student_name} className="w-full h-full object-cover" onError={(e) => (e.currentTarget.src = `https://ui-avatars.com/api/?name=${r.student_name}&background=random`)} />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-[8px] font-black opacity-30 text-primary"><span>NO</span></div>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 font-medium">{r.student_name}</td>
                        <td className="px-6 py-4 opacity-70 font-mono text-xs">{r.roll_number}</td>
                        <td className="px-6 py-4 opacity-70">
                          <span className="px-2 py-0.5 rounded-md bg-black/5 dark:bg-white/5 text-[9px] font-bold border border-border/50 uppercase">{r.department}</span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 py-1 rounded-lg text-[10px] font-black border uppercase tracking-wider ${getPeriodColor(pIdx)}`}>{r.period_name}</span>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`px-2 py-1 rounded text-[10px] font-bold ${r.status === 'Present' || r.status === 'PRESENT' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-amber-500/10 text-amber-500'}`}>{r.status}</span>
                        </td>
                        <td className="px-6 py-4 opacity-50 text-xs font-mono">{r.timestamp}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Matrix Table with Header in between (Screenshot 2 Header position) */}
            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="w-full text-left border-collapse">
                <thead className="bg-panel border-b border-border sticky top-0 z-20">
                  <tr className="text-[10px] font-black uppercase tracking-[0.2em] opacity-60">
                    <th className="px-6 py-5 sticky left-0 bg-[var(--panel)] z-30 border-r border-border min-w-[220px] text-primary">
                      <div className="flex items-center gap-2">
                        <Users size={14} />
                        <span>Student Name / Detail</span>
                      </div>
                    </th>
                    {periods.map((p, idx) => (
                      <th key={p.id} className="p-0 border-l border-border/20 bg-[var(--panel)]">
                        <div className={`py-5 text-center min-w-[100px] border-b-2 ${getPeriodColor(idx).split(' ')[1].replace('text-', 'border-')}`}>
                          <span className={getPeriodColor(idx).split(' ')[1]}>{p.name.includes('Period') ? p.name : `Period ${idx + 1}`}</span>
                          {p.start_time && <div className="text-[8px] opacity-40 font-bold mt-1 tracking-normal">{p.start_time}</div>}
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {getMatrixData().map((student, idx) => (
                    <tr key={idx} className="hover:bg-black/5 dark:hover:bg-white/5 transition-colors group">
                      <td className="px-6 py-4 sticky left-0 bg-[var(--panel)] z-10 border-r border-border shadow-md">
                        <div className="flex items-center space-x-3">
                          <div className="w-8 h-8 rounded-full border border-border overflow-hidden bg-black/5 shrink-0 group-hover:scale-110 transition-transform">
                            <img src={student.image_path ? `http://localhost:8000/${student.image_path}` : `https://ui-avatars.com/api/?name=${student.name}&background=random`} alt={student.name} className="w-full h-full object-cover" onError={(e) => (e.currentTarget.src = `https://ui-avatars.com/api/?name=${student.name}&background=random`)} />
                          </div>
                          <div className="flex flex-col overflow-hidden">
                            <span className="font-black text-sm tracking-tight truncate">{student.name}</span>
                            <span className="text-[10px] opacity-40 font-mono truncate">{student.roll}</span>
                          </div>
                        </div>
                      </td>
                      {periods.map(p => {
                        const status = student.periods[p.name];
                        const isPresent = status === 'Present' || status === 'PRESENT';
                        const isAbsent = status === 'Absent' || status === 'ABSENT';
                        return (
                          <td key={p.id} className="px-4 py-4 text-center border-l border-border/10">
                            {status ? (
                              <div className={`inline-flex items-center justify-center w-7 h-7 rounded-full font-black text-[10px] ${isPresent ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20' : isAbsent ? 'bg-red-500/10 text-red-500 border border-red-500/20' : 'bg-black/5 text-[var(--text-main)] opacity-30'}`}>{isPresent ? 'P' : isAbsent ? 'A' : '?'}</div>
                            ) : (
                              <span className="text-[10px] opacity-10 font-bold">-</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            
            <div className="flex justify-center mt-4">
               <button onClick={() => setViewMode('list')} className="text-[10px] font-black uppercase tracking-widest text-primary hover:opacity-100 opacity-60 transition-opacity">
                  Back to Detailed Activity Log
               </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Reports;


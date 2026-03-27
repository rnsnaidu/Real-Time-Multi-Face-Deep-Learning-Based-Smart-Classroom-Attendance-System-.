import { useState, useEffect } from 'react';
import { Download, FileSpreadsheet, FileText, Calendar as CalendarIcon, Clock, AlertCircle } from 'lucide-react';

const API_BASE = "http://localhost:8000/api";

const Reports = () => {
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [departments, setDepartments] = useState<{id: number, name: string}[]>([]);
  const [periods, setPeriods] = useState<{id: number, name: string}[]>([]);
  const [selectedDept, setSelectedDept] = useState('All Departments');
  const [selectedPeriod, setSelectedPeriod] = useState('All Periods');

  const [records, setRecords] = useState<any[]>([]);
  const [hasFiltered, setHasFiltered] = useState(false);
  const [isFiltering, setIsFiltering] = useState(false);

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

  const handleExport = (format: string) => {
    // Construct the export URL with current filters
    const exportUrl = `${API_BASE}/reports/export?format=${format}&date=${selectedDate}&dept=${encodeURIComponent(selectedDept)}&period=${encodeURIComponent(selectedPeriod)}`;
    
    // Trigger download by redirecting or opening in new tab
    window.location.href = exportUrl;
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Attendance Reports</h2>
        <div className="flex space-x-3">
          <button onClick={() => handleExport("csv")} className="bg-panel border border-border px-4 py-2 rounded-lg flex items-center space-x-2 hover:bg-black/5 dark:hover:bg-white/5 transition-colors">
            <FileSpreadsheet size={18} className="text-emerald-600 dark:text-emerald-400" />
            <span>Export CSV</span>
          </button>
          <button onClick={() => handleExport("pdf")} className="bg-primary text-white px-4 py-2 rounded-lg flex items-center space-x-2 hover:bg-opacity-90 transition-opacity">
            <Download size={18} />
            <span>Generate PDF</span>
          </button>
        </div>
      </div>

      <div className="bg-panel p-6 rounded-2xl border border-border shadow-sm flex flex-col space-y-6 transition-colors duration-300">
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

          <div className="flex items-end">
            <button 
              onClick={handleFilter}
              disabled={isFiltering}
              className="w-full py-2 bg-primary/10 text-primary font-bold rounded-lg hover:bg-primary/20 transition-all disabled:opacity-50"
            >
              {isFiltering ? "Filtering..." : "Filter Records"}
            </button>
          </div>
        </div>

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
        ) : (
          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full text-left">
              <thead className="bg-black/5 dark:bg-white/5 border-b border-border">
                <tr className="text-xs font-bold uppercase opacity-50">
                  <th className="px-6 py-4">Student Name</th>
                  <th className="px-6 py-4">Roll Number</th>
                  <th className="px-6 py-4">Department</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {records.map((r) => (
                  <tr key={r.id} className="hover:bg-black/5 dark:hover:bg-white/5 transition-colors">
                    <td className="px-6 py-4 font-medium">{r.student_name}</td>
                    <td className="px-6 py-4 opacity-70 font-mono text-xs">{r.roll_number}</td>
                    <td className="px-6 py-4 opacity-70">{r.department}</td>
                    <td className="px-6 py-4">
                      <span className="px-2 py-1 rounded bg-emerald-500/10 text-emerald-500 text-[10px] font-bold">PRESENT</span>
                    </td>
                    <td className="px-6 py-4 opacity-50 text-xs">{r.timestamp}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default Reports;


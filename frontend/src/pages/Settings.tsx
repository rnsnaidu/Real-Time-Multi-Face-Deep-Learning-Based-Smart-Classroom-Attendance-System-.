import { useState, useEffect } from 'react';
import { Plus, Trash2, Settings as SettingsIcon, Layers, Clock } from 'lucide-react';

const API_BASE = "http://localhost:8000/api";

const Settings = () => {
  const [departments, setDepartments] = useState<{ id: number, name: string }[]>([]);
  const [periods, setPeriods] = useState<{ id: number, name: string, start_time?: string, end_time?: string }[]>([]);
  
  const [newDepartment, setNewDepartment] = useState('');
  const [newPeriod, setNewPeriod] = useState({ name: '', start: '', end: '' });

  const fetchSettings = async () => {
    try {
      const [dRes, pRes] = await Promise.all([
        fetch(`${API_BASE}/departments`),
        fetch(`${API_BASE}/periods`)
      ]);
      setDepartments(await dRes.json());
      setPeriods(await pRes.json());
    } catch (err) {
      console.error("Failed to fetch settings:", err);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleAddDepartment = async () => {
    if (!newDepartment) return;
    try {
      await fetch(`${API_BASE}/departments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newDepartment })
      });
      setNewDepartment('');
      fetchSettings();
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddPeriod = async () => {
    if (!newPeriod.name) return;
    try {
      await fetch(`${API_BASE}/periods`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          name: newPeriod.name,
          start_time: newPeriod.start || null,
          end_time: newPeriod.end || null
        })
      });
      setNewPeriod({ name: '', start: '', end: '' });
      fetchSettings();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteDepartment = async (id: number) => {
    try {
      await fetch(`${API_BASE}/departments/${id}`, { method: "DELETE" });
      fetchSettings();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeletePeriod = async (id: number) => {
    try {
      await fetch(`${API_BASE}/periods/${id}`, { method: "DELETE" });
      fetchSettings();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      <div className="flex items-center space-x-3 mb-2">
        <SettingsIcon className="text-primary" size={28} />
        <h2 className="text-2xl font-bold">System Configuration</h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Department Management */}
        <div className="bg-panel rounded-2xl border border-border shadow-sm overflow-hidden flex flex-col h-fit">
          <div className="p-6 border-b border-border bg-black/5 dark:bg-white/5 flex items-center space-x-2">
            <Layers size={20} className="text-primary" />
            <h3 className="text-lg font-bold">Manage Departments</h3>
          </div>
          <div className="p-6 space-y-4">
            <div className="flex space-x-2">
              <input 
                type="text" 
                value={newDepartment}
                onChange={e => setNewDepartment(e.target.value)}
                placeholder="New Department Name"
                className="flex-1 bg-white dark:bg-black/20 border border-border rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-primary/50"
              />
              <button 
                onClick={handleAddDepartment}
                className="bg-primary text-white p-2 px-4 rounded-lg hover:bg-opacity-90 transition-opacity flex items-center space-x-2"
              >
                <Plus size={18} />
                <span>Add</span>
              </button>
            </div>
            
            <div className="space-y-2 max-h-[400px] overflow-y-auto pr-2">
              {departments.map((dept) => (
                <div key={dept.id} className="flex justify-between items-center p-3 px-4 rounded-xl border border-border bg-black/5 dark:bg-white/5 group hover:border-primary/30 transition-all">
                  <span className="font-medium">{dept.name}</span>
                  <button 
                    onClick={() => handleDeleteDepartment(dept.id)}
                    className="text-red-500 opacity-20 group-hover:opacity-100 hover:scale-110 transition-all"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Period Management */}
        <div className="bg-panel rounded-2xl border border-border shadow-sm overflow-hidden flex flex-col h-fit">
          <div className="p-6 border-b border-border bg-black/5 dark:bg-white/5 flex items-center space-x-2">
            <Clock size={20} className="text-primary" />
            <h3 className="text-lg font-bold">Attendance Periods</h3>
          </div>
          <div className="p-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input 
                type="text" 
                value={newPeriod.name}
                onChange={e => setNewPeriod({...newPeriod, name: e.target.value})}
                placeholder="Period Name"
                className="bg-white dark:bg-black/20 border border-border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-primary/50 text-sm"
              />
              <input 
                type="time" 
                value={newPeriod.start}
                onChange={e => setNewPeriod({...newPeriod, start: e.target.value})}
                className="bg-white dark:bg-black/20 border border-border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-primary/50 text-sm"
              />
              <button 
                onClick={handleAddPeriod}
                className="bg-primary text-white p-2 rounded-lg hover:bg-opacity-90 transition-opacity flex items-center justify-center space-x-2"
              >
                <Plus size={18} />
                <span>Add Period</span>
              </button>
            </div>
            
            <div className="space-y-2 max-h-[400px] overflow-y-auto pr-2">
              {periods.map((p) => (
                <div key={p.id} className="flex justify-between items-center p-3 px-4 rounded-xl border border-border bg-black/5 dark:bg-white/5 group hover:border-primary/30 transition-all">
                  <div className="flex flex-col">
                    <span className="font-medium text-primary">{p.name}</span>
                    {p.start_time && <span className="text-xs opacity-50">Starts at {p.start_time}</span>}
                  </div>
                  <button 
                    onClick={() => handleDeletePeriod(p.id)}
                    className="text-red-500 opacity-20 group-hover:opacity-100 hover:scale-110 transition-all"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}

              {periods.length === 0 && <p className="text-center opacity-30 italic py-4">No periods defined.</p>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;

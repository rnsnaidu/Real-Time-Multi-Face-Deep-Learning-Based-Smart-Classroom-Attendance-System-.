import { useState, useEffect, useRef } from 'react';
import { Plus, Trash2, Settings as SettingsIcon, Layers, Clock, Edit2, Check, X, RotateCcw, Camera, ShieldCheck, AlertCircle } from 'lucide-react';

const API_BASE = "http://localhost:8000/api";

const Settings = () => {
  const [departments, setDepartments] = useState<{ id: number, name: string }[]>([]);
  const [periods, setPeriods] = useState<{ id: number, name: string, start_time?: string, end_time?: string }[]>([]);
  
  const [newDepartment, setNewDepartment] = useState('');
  const [newPeriod, setNewPeriod] = useState({ name: '', start: '', end: '' });
  
  // EDIT STATES
  const [editingDeptId, setEditingDeptId] = useState<number | null>(null);
  const [editDeptName, setEditDeptName] = useState('');
  
  const [editingPeriodId, setEditingPeriodId] = useState<number | null>(null);
  const [editPeriodData, setEditPeriodData] = useState({ name: '', start: '' });

  // BIOMETRIC MODAL STATES
  const [isEnrolling, setIsEnrolling] = useState(false);
  const [enrollStatus, setEnrollStatus] = useState('idle'); // idle, capturing, finishing
  const [countdown, setCountdown] = useState(0);
  const videoRef = useRef<HTMLVideoElement>(null);

  // ADMIN PROFILE STATES
  const [adminProfile, setAdminProfile] = useState({
    fullName: '',
    username: localStorage.getItem('auth_user') || 'admin',
    password: '',
    confirmPassword: ''
  });
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);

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

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (adminProfile.password && adminProfile.password !== adminProfile.confirmPassword) {
      alert("Passwords do not match!");
      return;
    }

    setIsUpdatingProfile(true);
    try {
      const res = await fetch(`${API_BASE}/admin/update-profile`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          current_username: localStorage.getItem('auth_user'),
          new_username: adminProfile.username,
          full_name: adminProfile.fullName,
          password: adminProfile.password || null
        })
      });
      const data = await res.json();
      if (res.ok) {
        localStorage.setItem('auth_user', data.username);
        if (adminProfile.fullName) {
          localStorage.setItem('auth_full_name', adminProfile.fullName);
        }
        alert("Profile updated successfully!");
        setAdminProfile({ ...adminProfile, password: '', confirmPassword: '' });
      } else {
        alert(data.detail || "Update failed.");
      }
    } catch (err) {
      alert("Error updating profile.");
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  const startEnrollment = async () => {
    setIsEnrolling(true);
    setEnrollStatus('preview');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 400, height: 400, facingMode: 'user' } });
      if (videoRef.current) videoRef.current.srcObject = stream;
    } catch (err) {
      alert("Please allow camera access to register biometrics.");
      setIsEnrolling(false);
    }
  };

  const handleCapture = async () => {
    setEnrollStatus('counting');
    setCountdown(3);
    
    const countInterval = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          clearInterval(countInterval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    setTimeout(async () => {
      if (!videoRef.current) return;
      setEnrollStatus('finishing');
      
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      canvas.getContext('2d')?.drawImage(videoRef.current, 0, 0);
      const image = canvas.toDataURL('image/jpeg', 0.9);

      try {
        const res = await fetch(`${API_BASE}/admin/enroll-biometric`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            image,
            username: localStorage.getItem('auth_user') 
          })
        });
        const data = await res.json();
        if (res.ok) {
          setEnrollStatus('success');
          setTimeout(() => closeEnrollment(), 2000);
        } else {
          setEnrollStatus('error');
          alert(data.detail || "Enrollment failed.");
        }
      } catch (err) {
        setEnrollStatus('error');
      }
    }, 3500);
  };

  const closeEnrollment = () => {
    const stream = videoRef.current?.srcObject as MediaStream;
    stream?.getTracks().forEach(t => t.stop());
    setIsEnrolling(false);
    setEnrollStatus('idle');
  };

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
          end_time: null
        })
      });
      setNewPeriod({ name: '', start: '', end: '' });
      fetchSettings();
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateDepartment = async (id: number) => {
    if (!editDeptName) return;
    try {
      await fetch(`${API_BASE}/departments/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: editDeptName })
      });
      setEditingDeptId(null);
      fetchSettings();
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdatePeriod = async (id: number) => {
    if (!editPeriodData.name) return;
    try {
      await fetch(`${API_BASE}/periods/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          name: editPeriodData.name,
          start_time: editPeriodData.start || null,
          end_time: null 
        })
      });
      setEditingPeriodId(null);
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
                  {editingDeptId === dept.id ? (
                    <div className="flex-1 flex items-center space-x-2">
                      <input 
                        type="text"
                        value={editDeptName}
                        onChange={e => setEditDeptName(e.target.value)}
                        className="flex-1 bg-white dark:bg-black/10 border border-primary/30 rounded px-2 py-1 text-sm outline-none"
                        autoFocus
                      />
                      <button onClick={() => handleUpdateDepartment(dept.id)} className="p-1 text-emerald-500 hover:scale-110 transition-transform"><Check size={16} /></button>
                      <button onClick={() => setEditingDeptId(null)} className="p-1 text-red-500 hover:scale-110 transition-transform"><X size={16} /></button>
                    </div>
                  ) : (
                    <>
                      <span className="font-medium">{dept.name}</span>
                      <div className="flex items-center space-x-2">
                        <button 
                          onClick={() => {
                            setEditingDeptId(dept.id);
                            setEditDeptName(dept.name);
                          }}
                          className="text-primary opacity-0 group-hover:opacity-100 hover:scale-110 transition-all p-1"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button 
                          onClick={() => handleDeleteDepartment(dept.id)}
                          className="text-red-500 opacity-20 group-hover:opacity-100 hover:scale-110 transition-all p-1"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </>
                  )}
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
                  {editingPeriodId === p.id ? (
                    <div className="flex-1 grid grid-cols-2 gap-2 pr-2">
                      <input 
                        type="text"
                        value={editPeriodData.name}
                        onChange={e => setEditPeriodData({...editPeriodData, name: e.target.value})}
                        className="bg-white dark:bg-black/10 border border-primary/30 rounded px-2 py-1 text-sm outline-none"
                      />
                      <div className="flex items-center space-x-1">
                        <input 
                          type="time" 
                          value={editPeriodData.start}
                          onChange={e => setEditPeriodData({...editPeriodData, start: e.target.value})}
                          className="bg-white dark:bg-black/10 border border-primary/30 rounded px-2 py-1 text-sm outline-none flex-1"
                        />
                        <button onClick={() => handleUpdatePeriod(p.id)} className="p-1 text-emerald-500 hover:scale-110 transition-transform"><Check size={18} /></button>
                        <button onClick={() => setEditingPeriodId(null)} className="p-1 text-red-500 hover:scale-110 transition-transform"><X size={18} /></button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex flex-col">
                        <span className="font-medium text-primary">{p.name}</span>
                        {p.start_time && <span className="text-xs opacity-50">Starts at {p.start_time}</span>}
                      </div>
                      <div className="flex items-center space-x-2">
                        <button 
                          onClick={() => {
                            setEditingPeriodId(p.id);
                            setEditPeriodData({ name: p.name, start: p.start_time || '' });
                          }}
                          className="text-primary opacity-0 group-hover:opacity-100 hover:scale-110 transition-all p-1"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button 
                          onClick={() => handleDeletePeriod(p.id)}
                          className="text-red-500 opacity-20 group-hover:opacity-100 hover:scale-110 transition-all p-1"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ))}

              {periods.length === 0 && <p className="text-center opacity-30 italic py-4">No periods defined.</p>}
            </div>
          </div>
        </div>

        {/* Admin Profile & Biometric Management */}
        <div className="bg-panel rounded-2xl border border-border shadow-sm overflow-hidden flex flex-col h-fit lg:col-span-2">
          <div className="p-6 border-b border-border bg-black/5 dark:bg-white/5 flex justify-between items-center">
            <div className="flex items-center space-x-2">
              <div className="p-2 bg-primary/10 rounded-lg"><ShieldCheck size={20} className="text-primary" /></div>
              <div>
                <h3 className="text-lg font-bold">Account & Security</h3>
                <p className="text-xs opacity-50">Manage your administrative profile and biometric access</p>
              </div>
            </div>
          </div>
          
          <div className="p-10 max-w-4xl mx-auto w-full">
            <form onSubmit={handleUpdateProfile} className="space-y-10">
              {/* Row 1: Identity */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-left">
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase opacity-40 ml-1">Full Name</label>
                  <input 
                    type="text" 
                    placeholder="Enter your full name"
                    value={adminProfile.fullName}
                    onChange={e => setAdminProfile({...adminProfile, fullName: e.target.value})}
                    className="w-full bg-white dark:bg-black/20 border border-border rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-primary/50 transition-all font-medium"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase opacity-40 ml-1">Username</label>
                  <input 
                    type="text" 
                    value={adminProfile.username}
                    onChange={e => setAdminProfile({...adminProfile, username: e.target.value})}
                    className="w-full bg-white dark:bg-black/20 border border-border rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-primary/50 transition-all font-medium"
                  />
                </div>
              </div>

              {/* Row 2: Passwords */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-left">
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase opacity-40 ml-1">New Password</label>
                  <input 
                    type="password" 
                    placeholder="••••••••"
                    value={adminProfile.password}
                    onChange={e => setAdminProfile({...adminProfile, password: e.target.value})}
                    className="w-full bg-white dark:bg-black/20 border border-border rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-primary/50 transition-all font-medium"
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between items-center ml-1">
                    <label className="text-xs font-bold uppercase opacity-40">Confirm Password</label>
                    {adminProfile.confirmPassword && adminProfile.password !== adminProfile.confirmPassword && (
                      <span className="text-[10px] text-red-500 font-bold uppercase animate-pulse">Mismatch detected</span>
                    )}
                  </div>
                  <input 
                    type="password" 
                    placeholder="••••••••"
                    value={adminProfile.confirmPassword}
                    onChange={e => setAdminProfile({...adminProfile, confirmPassword: e.target.value})}
                    className={`w-full bg-white dark:bg-black/20 border rounded-xl px-4 py-3 outline-none focus:ring-2 transition-all font-medium ${
                      adminProfile.confirmPassword && adminProfile.password !== adminProfile.confirmPassword 
                      ? 'border-red-500/50 focus:ring-red-500/50 text-red-500' 
                      : 'border-border focus:ring-primary/50'
                    }`}
                  />
                </div>
              </div>

              {/* Row 3: Biometric Identity (Middle/Bottom) */}
              <div className="flex flex-col items-center justify-center p-10 bg-black/5 dark:bg-white/5 rounded-[2rem] border border-dashed border-border text-center">
                <div className="relative mb-6">
                  <div className="w-24 h-24 rounded-full bg-primary/10 flex items-center justify-center border-2 border-primary/30 border-dashed">
                    <Camera size={40} className="text-primary opacity-50" />
                  </div>
                  <div className="absolute -bottom-1 -right-1 bg-emerald-500 text-white p-1 rounded-full shadow-lg">
                    <Check size={14} />
                  </div>
                </div>
                
                <h4 className="font-bold mb-2">Biometric Identity</h4>
                <p className="text-sm opacity-50 mb-6 max-w-sm">
                  Enhance security with neural face recognition for lightning-fast, passwordless logins.
                </p>

                <button 
                  type="button"
                  onClick={startEnrollment}
                  className="px-8 py-3 bg-white dark:bg-black/40 border border-border font-bold rounded-xl hover:bg-black/5 dark:hover:bg-white/10 transition-colors flex items-center space-x-2"
                >
                  <ScanFace size={18} className="text-primary" />
                  <span>{adminProfile.fullName ? "Re-sync Face ID" : "Register Biometric Face"}</span>
                </button>
              </div>
              
              <button 
                type="submit" 
                disabled={isUpdatingProfile}
                className="w-full py-4 bg-primary text-white font-black uppercase tracking-widest text-sm rounded-2xl hover:scale-[1.01] active:scale-95 transition-all shadow-xl shadow-primary/20 disabled:opacity-50"
              >
                {isUpdatingProfile ? "Securing Account..." : "Save Profile Changes"}
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Biometric Enrollment Modal */}
      {isEnrolling && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-panel w-full max-w-md rounded-[2rem] border border-border shadow-2xl overflow-hidden">
            <div className="p-6 border-b border-border flex justify-between items-center">
              <div className="flex items-center space-x-2">
                <div className="p-2 bg-primary/10 rounded-lg"><ScanFace size={20} className="text-primary" /></div>
                <h3 className="font-bold">Biometric Enrollment</h3>
              </div>
              <button onClick={closeEnrollment} className="p-2 hover:bg-white/5 rounded-full transition-colors"><X size={20} /></button>
            </div>

            <div className="p-10 flex flex-col items-center text-center">
              <div className="relative w-64 h-64 mb-8">
                {/* Scanner guide */}
                <div className="absolute inset-0 rounded-full border-2 border-primary border-dashed animate-spin-slow opacity-30"></div>
                
                <div className="absolute inset-4 rounded-full border-2 border-primary bg-black overflow-hidden shadow-[0_0_30px_rgba(var(--primary-rgb),0.3)]">
                  <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover grayscale brightness-110" />
                  
                  {/* Overlay scanning line */}
                  <div className="absolute top-1/2 left-0 w-full h-0.5 bg-primary/50 shadow-[0_0_15px_rgba(var(--primary-rgb),1)] animate-scanner"></div>

                  {/* Countdown overlay */}
                  {enrollStatus === 'counting' && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/60 text-6xl font-black text-white animate-in zoom-in duration-300">
                      {countdown}
                    </div>
                  )}

                  {/* Success Overlay */}
                  {enrollStatus === 'success' && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-emerald-500/80 text-white animate-in zoom-in duration-300">
                      <Check size={64} className="mb-2" />
                      <span className="font-bold">IDENTITY SECURED</span>
                    </div>
                  )}
                  
                  {/* Error Overlay */}
                  {enrollStatus === 'error' && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-red-500/80 text-white animate-in zoom-in duration-300">
                      <AlertCircle size={64} className="mb-2" />
                      <span className="font-bold">FAILED</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-4 w-full">
                {enrollStatus === 'preview' && (
                  <>
                    <p className="text-sm opacity-60">Center your face in the circle for best identification results.</p>
                    <button 
                      onClick={handleCapture}
                      className="w-full py-4 bg-primary text-white font-bold rounded-2xl hover:scale-[1.02] active:scale-95 transition-all shadow-lg shadow-primary/20"
                    >
                      Start Auto-Capture
                    </button>
                  </>
                )}
                {enrollStatus === 'counting' && <p className="text-sm font-bold text-primary animate-pulse">Capturing in {countdown} seconds...</p>}
                {enrollStatus === 'finishing' && (
                  <div className="flex flex-col items-center gap-2">
                    <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                    <p className="text-sm font-bold">Securing your identity profile...</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Internal icon for scanface if lucide doesn't have it exactly
const ScanFace = ({ size = 20, className = "" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M7 2H5a2 2 0 0 0-2 2v2" />
    <path d="M17 2h2a2 2 0 0 1 2 2v2" />
    <path d="M7 22H5a2 2 0 0 1-2-2v-2" />
    <path d="M17 22h2a2 2 0 0 0 2-2v-2" />
    <path d="M8 14s1.5 2 4 2 4-2 4-2" />
    <path d="M9 9h.01" />
    <path d="M15 9h.01" />
  </svg>
);

export default Settings;

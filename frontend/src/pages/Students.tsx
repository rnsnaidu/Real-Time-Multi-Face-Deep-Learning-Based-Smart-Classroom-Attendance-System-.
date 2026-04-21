import { useState, useRef, useEffect } from 'react';
import { Upload, Plus, Trash2, Edit2, X } from 'lucide-react';

interface Student {
  id: number;
  name: string;
  roll_number: string;
  department: string;
  year: number;
  email: string;
  phone: string;
  status: string; 
  faceDataUrl?: string;
  image_url?: string; // Full URL for the registered face
}

const getMissingDetails = (student: Student) => {
  const missing = [];
  try {
    if (!student.name || String(student.name).trim() === '') missing.push("Name");
    if (!student.roll_number || String(student.roll_number).trim() === '') missing.push("Roll Number");
    if (!student.department || String(student.department).trim() === '') missing.push("Department");
    if (!student.year || student.year === 0) missing.push("Year");
    if (!student.email || String(student.email).trim() === '') missing.push("Email");
    if (!student.phone || String(student.phone).trim() === '') missing.push("Phone");
    if (student.status !== 'Enrolled') missing.push("Face Data");
  } catch (e) {
    console.error("Error calculating missing details:", e);
  }
  return missing;
};

const API_BASE = "http://localhost:8000/api";

const Students = () => {
  const [students, setStudents] = useState<Student[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [studentToDelete, setStudentToDelete] = useState<number | null>(null);
  const [currentStudent, setCurrentStudent] = useState<Partial<Student> | null>(null);
  const [isCaptureModalOpen, setIsCaptureModalOpen] = useState(false);
  const [captureStream, setCaptureStream] = useState<MediaStream | null>(null);
  const captureVideoRef = useRef<HTMLVideoElement>(null);
  const captureCanvasRef = useRef<HTMLCanvasElement>(null);
  const [activeStudentId, setActiveStudentId] = useState<number | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [departments, setDepartments] = useState<{id: number, name: string}[]>([]);
  const [selectedDeptFilter, setSelectedDeptFilter] = useState('All Departments');

  // Fetch students on mount
  const fetchStudents = async () => {
    setIsLoading(true);
    try {
      const [sRes, dRes] = await Promise.all([
        fetch(`${API_BASE}/students`),
        fetch(`${API_BASE}/departments`)
      ]);
      const data = await sRes.json();
      setDepartments(await dRes.json());
      // Map backend fields to frontend interface
      const mappedData = data.map((s: any) => ({
        id: s.id,
        name: s.name,
        roll_number: s.roll_number,
        department: s.department,
        year: s.year,
        email: s.email,
        phone: s.phone,
        status: s.embedding_status === "completed" ? "Enrolled" : "Pending",
        faceDataUrl: s.image_path,
        image_url: s.image_path ? `http://localhost:8000/${s.image_path}?t=${Date.now()}` : undefined
      }));
      setStudents(mappedData);
    } catch (err) {
      console.error("Failed to fetch students/departments:", err);
    } finally {
      setIsLoading(false);
    }
  };


  useEffect(() => {
    fetchStudents();
  }, []);

  const handleOpenModal = (student?: Student) => {
    if (student) {
      setCurrentStudent(student);
    } else {
      setCurrentStudent({ name: '', roll_number: '', department: '', year: 0, email: '', phone: '', status: 'Pending' });
    }
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setCurrentStudent(null);
    setIsCapturing(false);
    setCapturedImage(null);
    if (captureStream) {
      captureStream.getTracks().forEach(track => track.stop());
      setCaptureStream(null);
    }
  };

  const validatePhone = (phone: string) => {
    // Standard validation: 10 digits (digits only)
    const phoneRegex = /^\d{10}$/;
    // If it starts with +91 or has spaces, clean it first for validation
    const cleaned = phone.replace(/[\s\+\-]/g, '');
    // Take last 10 digits if it's longer (handle country codes)
    const target = cleaned.length > 10 ? cleaned.slice(-10) : cleaned;
    return phoneRegex.test(target);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const isEdit = !!currentStudent?.id;

      // Validate Phone Number
      if (currentStudent?.phone && !validatePhone(currentStudent.phone)) {
        alert("Invalid Phone Number. Please enter a valid 10-digit number.");
        return;
      }

      const url = isEdit ? `${API_BASE}/students/${currentStudent.id}` : `${API_BASE}/students`;
      const method = isEdit ? "PUT" : "POST";

      const response = await fetch(url, {
        method: method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: currentStudent?.name,
          roll_number: currentStudent?.roll_number,
          department: currentStudent?.department,
          year: Number(currentStudent?.year),
          email: currentStudent?.email,
          phone: currentStudent?.phone
        }),
      });

      if (!response.ok) {
        const err = await response.json();
        alert(err.detail || `Failed to ${isEdit ? 'update' : 'save'} student`);
        return;
      }

      const studentResult = await response.json();

      // IF FACE WAS CAPTURED, REGISTER IT IMMEDIATELY
      if (capturedImage) {
        const faceRes = await fetch(`${API_BASE}/students/${studentResult.id}/face`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ image: capturedImage })
        });
        
        if (!faceRes.ok) {
          const faceErr = await faceRes.json();
          alert(`Profile saved, but Biometric Enrollment FAILED: ${faceErr.detail}`);
        }
      }

      setCapturedImage(null);
      setIsCapturing(false);
      await fetchStudents();
      handleCloseModal();
    } catch (err) {
      console.error("Save error:", err);
      alert("Error saving student to database");
    }
  };

  const handleDeleteClick = (id: number) => {
    setStudentToDelete(id);
    setIsDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (studentToDelete !== null) {
      try {
        await fetch(`${API_BASE}/students/${studentToDelete}`, { method: "DELETE" });
        await fetchStudents();
        setIsDeleteModalOpen(false);
        setStudentToDelete(null);
      } catch (err) {
        console.error("Delete error:", err);
      }
    }
  };

  const cancelDelete = () => {
    setIsDeleteModalOpen(false);
    setStudentToDelete(null);
  };

  const openCaptureModalInPlace = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      setCaptureStream(stream);
      if (captureVideoRef.current) {
        captureVideoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error("Error accessing camera:", err);
      alert("Could not access camera. Please check permissions.");
      setIsCapturing(false);
    }
  };

  const openCaptureModal = async (id: number) => {
    setActiveStudentId(id);
    setIsCaptureModalOpen(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      setCaptureStream(stream);
      if (captureVideoRef.current) {
        captureVideoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error("Error accessing camera:", err);
      alert("Could not access camera. Please check permissions.");
    }
  };

  const closeCaptureModal = () => {
    if (captureStream) {
      captureStream.getTracks().forEach(track => {
        track.stop();
        track.enabled = false;
      });
      setCaptureStream(null);
    }
    if (captureVideoRef.current) {
      captureVideoRef.current.pause();
      captureVideoRef.current.srcObject = null;
      captureVideoRef.current.load();
    }
    setIsCaptureModalOpen(false);
    setActiveStudentId(null);
  };

  const handleCapture = async () => {
    const video = captureVideoRef.current;
    const canvas = captureCanvasRef.current;
    if (video && canvas && activeStudentId) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        // Draw WITHOUT mirroring — backend live frames are also un-mirrored,
        // so registration image must match that orientation for MSE to work.
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        const dataUrl = canvas.toDataURL('image/jpeg');
        
        // Save face data to backend
        try {
          await fetch(`${API_BASE}/students/${activeStudentId}/face`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ image: dataUrl })
          });
          await fetchStudents();
          closeCaptureModal();
        } catch (err) {
          console.error("Face registration error:", err);
          alert("Failed to save face data to backend");
        }
      }
    }
  };


  return (
    <div className="space-y-6 animate-in fade-in duration-300 relative">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold underline decoration-primary/20 underline-offset-8">Student Database</h2>
        <button onClick={() => handleOpenModal()} className="bg-primary text-white px-5 py-2.5 rounded-2xl flex items-center space-x-2 hover:bg-opacity-90 transition-all shadow-lg shadow-primary/20 active:scale-95">
          <Plus size={20} />
          <span className="font-bold">Add Student</span>
        </button>
      </div>

      <div className="flex flex-col space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setSelectedDeptFilter('All Departments')}
              className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all border ${
                selectedDeptFilter === 'All Departments'
                  ? 'bg-primary text-white border-primary shadow-lg shadow-primary/20 scale-105'
                  : 'bg-panel border-border opacity-50 hover:opacity-100'
              }`}
            >
              All Departments
            </button>
            {departments.map(dept => (
              <button
                key={dept.id}
                onClick={() => setSelectedDeptFilter(dept.name)}
                className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all border ${
                  selectedDeptFilter === dept.name
                    ? 'bg-primary text-white border-primary shadow-lg shadow-primary/20 scale-105'
                    : 'bg-panel border-border opacity-50 hover:opacity-100'
                }`}
              >
                {dept.name}
              </button>
            ))}
          </div>
          
          <div className="bg-panel border border-border px-4 py-2 rounded-xl shadow-sm">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-40 leading-none mb-1">Total Verified</p>
            <p className="text-lg font-black text-primary leading-none">
              {students.filter(s => selectedDeptFilter === 'All Departments' || s.department === selectedDeptFilter).length}
              <span className="text-[10px] opacity-30 ml-1.5 font-bold uppercase tracking-normal italic text-[var(--text-main)]">Students</span>
            </p>
          </div>
        </div>
      </div>

      <div className="bg-panel rounded-2xl border border-border shadow-sm overflow-hidden transition-colors duration-300">
        {isLoading ? (
          <div className="p-12 text-center flex flex-col items-center space-y-4">
            <div className="w-12 h-12 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
            <p className="opacity-50">Syncing with database...</p>
          </div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead className="bg-black/5 dark:bg-white/5 border-b border-border">
              <tr>
                <th className="px-6 py-4 font-medium text-sm text-[var(--text-main)] opacity-70">Photo</th>
                <th className="px-6 py-4 font-medium text-sm text-[var(--text-main)] opacity-70">Roll No</th>
                <th className="px-6 py-4 font-medium text-sm text-[var(--text-main)] opacity-70">Full Name</th>
                <th className="px-6 py-4 font-medium text-sm text-[var(--text-main)] opacity-70">Department</th>
                <th className="px-6 py-4 font-medium text-sm text-[var(--text-main)] opacity-70">Year</th>
                <th className="px-6 py-4 font-medium text-sm text-[var(--text-main)] opacity-70">Email</th>
                <th className="px-6 py-4 font-medium text-sm text-[var(--text-main)] opacity-70">Phone</th>
                <th className="px-6 py-4 font-medium text-sm text-[var(--text-main)] opacity-70">Record</th>
                <th className="px-6 py-4 font-medium text-sm text-[var(--text-main)] opacity-70 text-right">Actions</th>
                <th className="px-6 py-4 font-medium text-sm text-[var(--text-main)] opacity-70 text-center">Reg. Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {(() => {
                const filtered = students.filter(s => selectedDeptFilter === 'All Departments' || s.department === selectedDeptFilter);
                if (filtered.length === 0) {
                  return (
                    <tr>
                      <td colSpan={10} className="px-6 py-10 text-center opacity-50 font-medium italic underline decoration-primary/20 underline-offset-8">
                        No students found in {selectedDeptFilter}
                      </td>
                    </tr>
                  );
                }
                return filtered.map((student) => (
                  <tr key={student.id} className="hover:bg-black/5 dark:hover:bg-white/5 transition-colors group">
                    <td className="px-6 py-3">
                      <div className="w-12 h-12 rounded-xl border border-border overflow-hidden bg-black/5 dark:bg-white/5 shadow-sm group-hover:scale-110 transition-transform duration-300">
                        {student.status === 'Enrolled' && student.image_url ? (
                          <img 
                            src={student.image_url} 
                            alt={student.name} 
                            className="w-full h-full object-cover" 
                            onError={(e) => (e.currentTarget.src = `https://ui-avatars.com/api/?name=${student.name}&background=random`)}
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[10px] font-black opacity-30 text-primary">
                            <span>EMPTY</span>
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 font-medium whitespace-nowrap text-primary">{student.roll_number}</td>
                    <td className="px-6 py-4 whitespace-nowrap font-bold">{student.name}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded-lg bg-black/5 dark:bg-white/5 text-[10px] font-bold border border-border/50 uppercase opacity-60">
                        {student.department}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-xs font-bold opacity-60">{student.year}y</td>
                    <td className="px-6 py-4 whitespace-nowrap text-xs opacity-40">{student.email || '-'}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-xs opacity-40">{student.phone || '-'}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span 
                        className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-widest ${
                          student.status === 'Enrolled' 
                            ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20' 
                            : 'bg-amber-500/10 text-amber-500 border border-amber-500/20'
                        }`}
                      >
                        {student.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 flex items-center justify-end space-x-3 whitespace-nowrap">
                      {/* Redundant face update buttons removed per request */}
                      <button onClick={() => handleOpenModal(student)} className="p-2 text-[var(--text-main)] opacity-50 hover:opacity-100 hover:text-primary transition-all bg-black/5 dark:bg-white/5 rounded-full"><Edit2 size={18} /></button>
                      <button onClick={() => handleDeleteClick(student.id)} className="p-2 text-[var(--text-main)] opacity-50 hover:opacity-100 hover:text-red-500 transition-all bg-black/5 dark:bg-white/5 rounded-full"><Trash2 size={18} /></button>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      {(() => {
                        const missing = getMissingDetails(student);
                        const isComplete = missing.length === 0;
                        return (
                          <div 
                            title={isComplete ? "All profile details and biometrics verified." : `Missing: ${missing.join(', ')}`}
                            className={`inline-flex items-center space-x-2 px-3 py-1.5 rounded-full text-[10px] font-bold tracking-wider uppercase cursor-help transition-all transform hover:scale-105 border ${
                              isComplete 
                                ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' 
                                : 'bg-red-500/10 text-red-500 border-red-500/20 shadow-lg shadow-red-500/5'
                            }`}
                          >
                            <div className={`w-1.5 h-1.5 rounded-full ${isComplete ? 'bg-emerald-500' : 'bg-red-500 animate-pulse'}`}></div>
                            <span>{isComplete ? 'Complete' : 'Incomplete'}</span>
                          </div>
                        );
                      })()}
                    </td>
                  </tr>
                ));
              })()}
            </tbody>
          </table>
        )}
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 animate-in fade-in">
          <div className="bg-panel w-full max-w-xl rounded-3xl border border-border shadow-2xl p-8 m-4 animate-in zoom-in-95 max-h-[90vh] overflow-y-auto custom-scrollbar">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-2xl font-bold">{currentStudent?.id ? 'Edit Student Profile' : 'Register New Student'}</h3>
              <button onClick={handleCloseModal} className="p-1 text-[var(--text-main)] opacity-50 hover:opacity-100 transition-opacity">
                <X size={24} />
              </button>
            </div>

            {/* REGISTERED FACE DISPLAY / UPDATE WATERMARK */}
            {!isCapturing && (
              <div className="flex flex-col items-center mb-10 pt-2">
                <div 
                  className="relative group cursor-pointer"
                  onClick={() => {
                    setIsCapturing(true);
                    openCaptureModalInPlace();
                  }}
                >
                  <div className="w-40 h-40 rounded-full border-4 border-primary/30 overflow-hidden shadow-2xl transition-all group-hover:border-primary group-hover:scale-105">
                    {currentStudent?.status === 'Enrolled' ? (
                      <img 
                        src={currentStudent.image_url} 
                        alt="Registered Face" 
                        className="w-full h-full object-cover"
                        onError={(e) => (e.currentTarget.src = `https://ui-avatars.com/api/?name=${currentStudent.name}&background=random&size=128`)}
                      />
                    ) : (
                      <div className="w-full h-full bg-black/10 dark:bg-white/10 flex items-center justify-center">
                         <Upload size={32} className="opacity-20" />
                      </div>
                    )}
                    
                    {/* WATERMARK OVERLAY */}
                    <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-[2px]">
                      <Upload size={20} className="text-white mb-1" />
                      <span className="text-[10px] text-white font-bold uppercase tracking-widest text-center px-2">Update Face</span>
                    </div>
                  </div>

                  {currentStudent?.status === 'Enrolled' && (
                    <div className="absolute top-1 right-1 bg-emerald-500 text-white p-1.5 rounded-full border-2 border-panel shadow-sm">
                      <div className="w-2 h-2 rounded-full bg-white animate-pulse" />
                    </div>
                  )}
                </div>

                {currentStudent?.status === 'Enrolled' ? (
                  <p className="text-[10px] uppercase tracking-widest font-bold opacity-40 mt-3 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full"></span>
                    Biometric Identity Verified
                  </p>
                ) : (
                  <p className="text-xs uppercase tracking-widest font-extrabold text-red-500 mt-3 drop-shadow-sm">
                    ⚠️ Face NOT Registered
                  </p>
                )}
              </div>
            )}
            
            <form onSubmit={handleSave} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider mb-1 opacity-50">Roll Number</label>
                    <input 
                      type="text" 
                      required
                      value={currentStudent?.roll_number || ''} 
                      onChange={e => setCurrentStudent({...currentStudent, roll_number: e.target.value})}
                      className="w-full bg-white dark:bg-black/20 border border-border rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all font-mono"
                      placeholder="e.g. 21HP1A0XXX"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider mb-1 opacity-50">Full Name</label>
                    <input 
                      type="text" 
                      required
                      value={currentStudent?.name || ''} 
                      onChange={e => setCurrentStudent({...currentStudent, name: e.target.value})}
                      className="w-full bg-white dark:bg-black/20 border border-border rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                      placeholder="Enter student name"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider mb-1 opacity-50">Department</label>
                    <select 
                      value={currentStudent?.department || ''} 
                      onChange={e => setCurrentStudent({...currentStudent, department: e.target.value})}
                      className="w-full bg-white dark:bg-black/20 border border-border rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all text-[var(--text-main)]"
                    >
                      <option value="" disabled>Select Department</option>
                      {departments.map(d => (
                        <option key={d.id} value={d.name}>{d.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider mb-1 opacity-50">Year of Study</label>
                    <select 
                      value={currentStudent?.year || ''} 
                      onChange={e => setCurrentStudent({...currentStudent, year: parseInt(e.target.value)})}
                      className="w-full bg-white dark:bg-black/20 border border-border rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all text-[var(--text-main)]"
                    >
                      <option value="" disabled>Select Year</option>
                      <option value={1}>1st Year</option>
                      <option value={2}>2nd Year</option>
                      <option value={3}>3rd Year</option>
                      <option value={4}>4th Year</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider mb-1 opacity-50">Email Address</label>
                    <input 
                      type="email" 
                      value={currentStudent?.email || ''} 
                      onChange={e => setCurrentStudent({...currentStudent, email: e.target.value})}
                      className="w-full bg-white dark:bg-black/20 border border-border rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                      placeholder="student@college.edu"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider mb-1 opacity-50">Phone Number</label>
                    <input 
                      type="tel" 
                      value={currentStudent?.phone || ''} 
                      onChange={e => setCurrentStudent({...currentStudent, phone: e.target.value})}
                      className="w-full bg-white dark:bg-black/20 border border-border rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                      placeholder="+91 XXXXX XXXXX"
                    />
                  </div>
                </div>

              {/* INLINE FACE CAPTURE SECTION (ONLY SHOW WHEN ACTIVE) */}
              {isCapturing && (
                <div className="pt-2">
                  <label className="block text-xs font-bold uppercase tracking-wider mb-2 opacity-50">
                    Neural Scan in Progress
                  </label>
                  
                  <div className="relative aspect-square max-w-[280px] mx-auto bg-black rounded-3xl overflow-hidden border-2 border-primary/50 shadow-2xl group animate-in zoom-in-95">
                    <video 
                      ref={captureVideoRef} 
                      autoPlay 
                      muted 
                      playsInline 
                      className="w-full h-full object-cover scale-x-[-1]" 
                    />
                    <div className="absolute inset-8 border-2 border-white/10 rounded-full animate-pulse pointer-events-none" />
                    <button 
                      type="button"
                      onClick={async () => {
                        const video = captureVideoRef.current;
                        const canvas = captureCanvasRef.current;
                        if (video && canvas) {
                          const ctx = canvas.getContext('2d');
                          if (ctx) {
                            canvas.width = video.videoWidth;
                            canvas.height = video.videoHeight;
                            ctx.drawImage(video, 0, 0);
                            const dataUrl = canvas.toDataURL('image/jpeg');
                            setCapturedImage(dataUrl);
                            setIsCapturing(false);
                            captureStream?.getTracks().forEach(t => t.stop());
                            setCaptureStream(null);
                          }
                        }
                      }}
                      className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-white text-black px-8 py-3 rounded-full font-bold text-xs shadow-2xl active:scale-95 transition-all hover:bg-opacity-90"
                    >
                      CONFIRM BIOMETRICS
                    </button>
                  </div>
                  <canvas ref={captureCanvasRef} className="hidden" />
                </div>
              )}

              {capturedImage && !isCapturing && (
                <div className="pt-2">
                  <label className="block text-xs font-bold uppercase tracking-wider mb-2 opacity-50">Biometric Template Ready</label>
                  <div className="relative aspect-square max-w-[200px] mx-auto bg-black rounded-3xl overflow-hidden border-4 border-emerald-500 shadow-xl group">
                    <img src={capturedImage} alt="Captured" className="w-full h-full object-cover" />
                    <button 
                      type="button" 
                      onClick={() => {
                        setCapturedImage(null);
                        setIsCapturing(true);
                        openCaptureModalInPlace();
                      }}
                      className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center transition-opacity text-white font-bold"
                    >
                      <Upload size={24} className="mb-2" />
                      <span className="text-[10px] uppercase tracking-widest">Retake Photo</span>
                    </button>
                  </div>
                </div>
              )}

              <div className="pt-4 flex flex-col space-y-3">
                <button 
                  type="submit" 
                  disabled={isCapturing}
                  className="w-full py-3.5 rounded-xl bg-primary text-white font-bold shadow-lg shadow-primary/20 hover:bg-opacity-90 active:scale-[0.98] transition-all disabled:opacity-50"
                >
                  {currentStudent?.id ? 'Sync & Update Profile' : 'Finalize & Enroll Student'}
                </button>
                <button 
                  type="button" 
                  onClick={handleCloseModal} 
                  className="w-full py-2.5 rounded-xl border border-border text-xs font-bold opacity-60 hover:opacity-100 transition-opacity"
                >
                  Discard Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 animate-in fade-in">
          <div className="bg-panel w-full max-w-sm rounded-2xl border border-border shadow-xl p-6 m-4 animate-in zoom-in-95">
            <h3 className="text-lg font-bold mb-2">Delete Student</h3>
            <p className="opacity-70 mb-6">Are you sure you want to delete this student? This action cannot be undone.</p>
            <div className="flex justify-end space-x-3">
              <button onClick={cancelDelete} className="px-4 py-2 rounded-lg border border-border hover:bg-black/5 dark:hover:bg-white/5 transition-colors">
                Cancel
              </button>
              <button onClick={confirmDelete} className="px-4 py-2 rounded-lg bg-red-500 text-white hover:bg-red-600 transition-colors">
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Face Capture Modal */}
      {isCaptureModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-[60] animate-in fade-in">
          <div className="bg-panel w-full max-w-xl rounded-2xl border border-border shadow-2xl p-6 m-4 animate-in zoom-in-95 overflow-hidden">
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                <h3 className="text-xl font-bold text-red-500">Live Face Recording</h3>
              </div>
              <button 
                onClick={closeCaptureModal} 
                className="p-2 bg-white/10 hover:bg-white/20 rounded-full transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <div className="relative aspect-video bg-black rounded-xl overflow-hidden mb-6 border border-white/10 group">
              <video 
                ref={captureVideoRef} 
                autoPlay 
                muted 
                playsInline 
                className="w-full h-full object-cover scale-x-[-1]" 
              />
              <div className="absolute inset-0 pointer-events-none border-2 border-primary/30 rounded-full m-8 scale-x-75 animate-pulse opacity-40"></div>
              <div className="absolute bottom-4 left-0 right-0 text-center text-xs text-white/60 bg-black/40 py-1">
                Please center your face within the frame
              </div>
            </div>

            <canvas ref={captureCanvasRef} className="hidden" />

            <div className="flex flex-col space-y-3">
              <button 
                onClick={handleCapture}
                className="w-full py-4 rounded-xl bg-primary text-white font-bold text-lg hover:bg-primary/90 transition-all shadow-lg active:scale-[0.98] flex items-center justify-center space-x-2"
              >
                <div className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin hidden"></div>
                <span>Capture & Register Face</span>
              </button>
              <button 
                onClick={closeCaptureModal}
                className="w-full py-3 rounded-xl border border-border font-medium hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
              >
                Cancel
              </button>
            </div>
            
            <p className="mt-4 text-center text-[10px] opacity-40 uppercase tracking-widest font-bold">
              AI Powered Face Identification System
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default Students;

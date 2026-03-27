import { useState, useRef, useEffect } from 'react';
import { Upload, Plus, Trash2, Edit2, X } from 'lucide-react';

interface Student {
  id: number;
  name: string;
  roll_number: string;
  department: string;
  status: string; // Map "embedding_status" from backend to "status"
  faceDataUrl?: string;
}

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
  const [departments, setDepartments] = useState<{id: number, name: string}[]>([]);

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
        status: s.embedding_status === "completed" ? "Enrolled" : "Pending",
        faceDataUrl: s.image_path // In a real app, this would be a full URL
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
      setCurrentStudent({ name: '', roll_number: '', department: '', status: 'Pending' });
    }
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setCurrentStudent(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await fetch(`${API_BASE}/students`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: currentStudent?.name,
          roll_number: currentStudent?.roll_number,
          department: currentStudent?.department
        }),
      });

      if (!response.ok) {
        const err = await response.json();
        alert(err.detail || "Failed to save student");
        return;
      }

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
        <h2 className="text-2xl font-bold">Student Database</h2>
        <button onClick={() => handleOpenModal()} className="bg-primary text-white px-4 py-2 rounded-lg flex items-center space-x-2 hover:bg-opacity-90 transition-opacity">
          <Plus size={18} />
          <span>Add Student</span>
        </button>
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
                <th className="px-6 py-4 font-medium text-sm text-[var(--text-main)] opacity-70">Name</th>
                <th className="px-6 py-4 font-medium text-sm text-[var(--text-main)] opacity-70">Roll No</th>
                <th className="px-6 py-4 font-medium text-sm text-[var(--text-main)] opacity-70">Department</th>
                <th className="px-6 py-4 font-medium text-sm text-[var(--text-main)] opacity-70">Face Data</th>
                <th className="px-6 py-4 font-medium text-sm text-[var(--text-main)] opacity-70 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {students.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center opacity-50">No students registered yet.</td>
                </tr>
              ) : (
                students.map((student) => (
                  <tr key={student.id} className="hover:bg-black/5 dark:hover:bg-white/5 transition-colors">
                    <td className="px-6 py-4 font-medium whitespace-nowrap">{student.name}</td>
                    <td className="px-6 py-4 whitespace-nowrap">{student.roll_number}</td>
                    <td className="px-6 py-4 whitespace-nowrap">{student.department}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        student.status === 'Enrolled' 
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' 
                          : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                      }`}>
                        {student.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 flex items-center justify-end space-x-3 whitespace-nowrap">
                      <button onClick={() => openCaptureModal(student.id)} className="p-1.5 px-3 bg-white dark:bg-black/20 border border-[var(--border)] rounded-md text-xs flex items-center space-x-1.5 hover:bg-black/5 dark:hover:bg-white/10 transition-colors">
                        <Upload size={14} /> <span>{student.status === 'Enrolled' ? 'Update Face' : 'Register Face'}</span>
                      </button>
                      <button onClick={() => handleOpenModal(student)} className="p-1 text-[var(--text-main)] opacity-50 hover:opacity-100 hover:text-primary transition-all"><Edit2 size={16} /></button>
                      <button onClick={() => handleDeleteClick(student.id)} className="p-1 text-[var(--text-main)] opacity-50 hover:opacity-100 hover:text-red-500 transition-all"><Trash2 size={16} /></button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 animate-in fade-in">
          <div className="bg-panel w-full max-w-md rounded-2xl border border-border shadow-xl p-6 m-4 animate-in zoom-in-95">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold">{currentStudent?.id ? 'Edit Student' : 'Add Student'}</h3>
              <button onClick={handleCloseModal} className="p-1 text-[var(--text-main)] opacity-50 hover:opacity-100 transition-opacity">
                <X size={20} />
              </button>
            </div>
            
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1 opacity-70">Name</label>
                <input 
                  type="text" 
                  required
                  value={currentStudent?.name || ''} 
                  onChange={e => setCurrentStudent({...currentStudent, name: e.target.value})}
                  className="w-full bg-white dark:bg-black/20 border border-border rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary/50"
                  placeholder="e.g. John Doe"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1 opacity-70">Roll Number</label>
                <input 
                  type="text" 
                  required
                  value={currentStudent?.roll_number || ''} 
                  onChange={e => setCurrentStudent({...currentStudent, roll_number: e.target.value})}
                  className="w-full bg-white dark:bg-black/20 border border-border rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary/50"
                  placeholder="e.g. CS101"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1 opacity-70">Department</label>
                <select 
                  required
                  value={currentStudent?.department || ''} 
                  onChange={e => setCurrentStudent({...currentStudent, department: e.target.value})}
                  className="w-full bg-white dark:bg-black/20 border border-border rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary/50 text-[var(--text-main)]"
                >
                  <option value="" disabled>Select Department</option>
                  {departments.map(d => (
                    <option key={d.id} value={d.name}>{d.name}</option>
                  ))}
                </select>
              </div>

              <div className="pt-4 flex justify-end space-x-3">
                <button type="button" onClick={handleCloseModal} className="px-4 py-2 rounded-lg border border-border hover:bg-black/5 dark:hover:bg-white/5 transition-colors">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 rounded-lg bg-primary text-white hover:bg-opacity-90 transition-opacity">
                  {currentStudent?.id ? 'Save Changes' : 'Add Student'}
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

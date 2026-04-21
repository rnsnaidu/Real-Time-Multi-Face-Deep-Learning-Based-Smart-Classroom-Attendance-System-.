import React, { useState, useRef, useEffect } from 'react';
import { Lock, User, Eye, EyeOff, ShieldCheck, ScanFace, ArrowLeft, Camera, AlertCircle } from 'lucide-react';

interface LoginProps {
  onLogin: (username: string) => void;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // BIOMETRIC STATES
  const [isBiometricMode, setIsBiometricMode] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [biometricStatus, setBiometricStatus] = useState('Position your face in the center');

  useEffect(() => {
    let stream: MediaStream | null = null;
    if (isBiometricMode) {
      navigator.mediaDevices.getUserMedia({ video: true }).then(s => {
        stream = s;
        if (videoRef.current) {
          videoRef.current.srcObject = s;
        }
      });
    }
    return () => stream?.getTracks().forEach(t => t.stop());
  }, [isBiometricMode]);

  const handleBiometricLogin = async () => {
    if (!videoRef.current) return;
    setIsLoading(true);
    setBiometricStatus('Authenticating biometric signature...');

    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    canvas.getContext('2d')?.drawImage(videoRef.current, 0, 0);
    const image = canvas.toDataURL('image/jpeg');

    try {
      const response = await fetch('http://localhost:8000/api/login/biometric', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image }),
      });

      if (response.ok) {
        const data = await response.json();
        setBiometricStatus('Access Granted. Redirecting...');
        setTimeout(() => {
          localStorage.setItem('auth_user', data.username);
          localStorage.setItem('auth_full_name', data.full_name || data.username);
          localStorage.setItem('auth_role', data.role || 'Faculty');
          onLogin(data.username);
        }, 1000);
      } else {
        const errData = await response.json();
        setError(errData.detail);
        setBiometricStatus('Verification failed. Try again.');
      }
    } catch (err) {
      setError('Biometric sensor unavailable.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      const response = await fetch('http://localhost:8000/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      if (response.ok) {
        const data = await response.json();
        localStorage.setItem('auth_user', data.username);
        localStorage.setItem('auth_full_name', data.full_name || data.username);
        localStorage.setItem('auth_role', data.role || 'Faculty');
        onLogin(data.username);
      } else {
        const errData = await response.json();
        setError(errData.detail || 'Invalid username or password');
      }
    } catch (err) {
      setError('Connection refused. Is the backend running?');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#0f172a] overflow-hidden relative" style={{ 
      backgroundImage: 'url(/login-bg.jpg)',
      backgroundSize: 'cover',
      backgroundPosition: 'center'
    }}>
      <div className="absolute inset-0 bg-[#0f172a]/70 backdrop-blur-[2px]"></div>
      <div className="absolute top-0 -left-40 w-80 h-80 bg-blue-600 rounded-full mix-blend-multiply filter blur-[120px] opacity-20 animate-blob"></div>
      <div className="absolute bottom-0 -right-40 w-80 h-80 bg-indigo-600 rounded-full mix-blend-multiply filter blur-[120px] opacity-20 animate-blob animation-delay-2000"></div>

      <div className="w-full max-w-md p-8 relative z-10">
        <div className="glass-card p-10 rounded-[2.5rem] border border-white/10 shadow-2xl backdrop-blur-xl bg-white/5 transition-all duration-500">
          
          {!isBiometricMode ? (
            <div className="animate-in slide-in-from-left duration-500">
              <div className="flex flex-col items-center mb-8">
                <div className="w-20 h-20 bg-gradient-to-tr from-blue-600 to-indigo-500 rounded-3xl flex items-center justify-center shadow-lg shadow-blue-500/20 mb-6 group transition-transform hover:scale-110 duration-500">
                  <ShieldCheck size={40} className="text-white group-hover:rotate-12 transition-transform" />
                </div>
                <h1 className="text-3xl font-black text-white tracking-tight text-center leading-none">System Login</h1>
                <p className="text-white/40 text-[10px] font-bold uppercase tracking-widest mt-3">Neural Authentication Gateway</p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-white/40 ml-1">Admin Identity</label>
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-white/20 group-focus-within:text-blue-500 transition-colors">
                      <User size={18} />
                    </div>
                    <input
                      type="text" required value={username} onChange={(e) => setUsername(e.target.value)}
                      className="w-full pl-11 pr-4 py-4 bg-white/5 border border-white/10 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 text-white placeholder:text-white/10 transition-all font-medium"
                      placeholder="Username"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-white/40 ml-1">Security Key</label>
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-white/20 group-focus-within:text-blue-500 transition-colors">
                      <Lock size={18} />
                    </div>
                    <input
                      type={showPassword ? "text" : "password"} required value={password} onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-11 pr-12 py-4 bg-white/5 border border-white/10 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 text-white placeholder:text-white/10 transition-all font-medium"
                      placeholder="••••••••"
                    />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute inset-y-0 right-0 pr-4 flex items-center text-white/20 hover:text-white transition-colors">
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>

                {error && (
                  <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-2xl text-red-400 text-xs font-semibold flex items-center gap-2">
                    <div className="bg-red-500 w-1.5 h-1.5 rounded-full pulse"></div> {error}
                  </div>
                )}

                <button
                  type="submit" disabled={isLoading}
                  className={`w-full py-4 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-black text-sm uppercase tracking-widest shadow-xl shadow-blue-900/40 hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-3 ${isLoading ? 'opacity-70 cursor-wait' : ''}`}
                >
                  {isLoading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div> : 'Secure Sign In'}
                </button>
              </form>

              <div className="relative my-8">
                <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-white/5"></div></div>
                <div className="relative flex justify-center text-[10px] font-bold uppercase tracking-tighter"><span className="bg-[#1a233b] px-4 text-white/20">or alternative</span></div>
              </div>

              <button 
                onClick={() => setIsBiometricMode(true)}
                className="w-full py-4 rounded-2xl border border-white/10 hover:border-blue-500/50 hover:bg-blue-500/5 text-white/70 hover:text-white font-bold text-xs uppercase tracking-widest transition-all flex items-center justify-center gap-3"
              >
                <ScanFace size={18} className="text-blue-500" />
                <span>Try Biometric Access</span>
              </button>
            </div>
          ) : (
            <div className="animate-in slide-in-from-right duration-500 flex flex-col items-center">
              <button onClick={() => setIsBiometricMode(false)} className="self-start mb-6 text-white/40 hover:text-white flex items-center gap-2 text-xs font-bold transition-all">
                <ArrowLeft size={16} /> BACK TO PASSWORD
              </button>

              <div className="w-20 h-20 bg-blue-500/10 rounded-3xl flex items-center justify-center mb-6">
                <ScanFace size={40} className="text-blue-500 animate-pulse" />
              </div>

              <h2 className="text-2xl font-black text-white text-center">Face ID Scan</h2>
              <p className="text-white/40 text-xs mt-2 text-center mb-8">{biometricStatus}</p>

              <div className="relative w-full aspect-square max-w-[240px] mb-10 group">
                <div className="absolute inset-0 rounded-full border-2 border-blue-500/30 border-dashed animate-spin-slow"></div>
                <div className="absolute inset-4 rounded-full border border-blue-500 p-1.5 shadow-[0_0_20px_rgba(59,130,246,0.5)]">
                  <div className="w-full h-full rounded-full overflow-hidden bg-black/40 grayscale group-hover:grayscale-0 transition-all duration-700">
                    <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
                  </div>
                </div>
                <div className="absolute top-1/2 left-0 w-full h-[1px] bg-blue-500/50 shadow-[0_0_10px_rgba(59,130,246,0.8)] animate-scanner z-10"></div>
              </div>

              {error && <p className="text-red-400 text-xs font-semibold mb-6 flex items-center gap-2 animate-bounce"><AlertCircle size={14} /> {error}</p>}

              <button 
                onClick={handleBiometricLogin}
                disabled={isLoading}
                className="w-full py-4 rounded-2xl bg-white text-black font-black text-sm uppercase tracking-widest hover:scale-105 active:scale-95 transition-all flex items-center justify-center gap-3 shadow-2xl shadow-white/10"
              >
                {isLoading ? <div className="w-5 h-5 border-2 border-black/20 border-t-black rounded-full animate-spin"></div> : (
                  <>
                    <Camera size={18} />
                    SCAN & VERIFY
                  </>
                )}
              </button>
            </div>
          )}

          <div className="mt-10 pt-8 border-t border-white/5 text-center">
            <p className="text-[10px] text-white/20 font-bold uppercase tracking-widest italic">
              Quantum Secure AI Layer v4.0
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;

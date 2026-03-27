import { useEffect, useRef, useState, useCallback } from 'react';
import { Video, ShieldAlert, Cpu, Activity, AlertCircle, CheckCircle2, Timer, Users } from 'lucide-react';

const SESSION_DURATION = 30; // seconds

const LiveMonitor = () => {
  const videoRef   = useRef<HTMLVideoElement>(null);
  const canvasRef  = useRef<HTMLCanvasElement>(null);
  const streamRef  = useRef<MediaStream | null>(null);
  const wsRef      = useRef<WebSocket | null>(null);
  const isCameraOnRef = useRef(false);
  const verifiedThisSession = useRef<Set<string>>(new Set());

  const [isCameraOn,    setIsCameraOn]    = useState(false);
  const [fps,           setFps]           = useState(0);
  const [detectionsCount, setDetectionsCount] = useState(0);
  const [wsStatus,      setWsStatus]      = useState<'connecting'|'open'|'closed'>('connecting');
  const [countdown,     setCountdown]     = useState<number | null>(null); // null = not running
  const [sessionDone,   setSessionDone]   = useState(false);
  const [presentNames,  setPresentNames]  = useState<string[]>([]);   // confirmed this session
  const [alerts,        setAlerts]        = useState<any[]>([]);
  const [toasts,        setToasts]        = useState<{name: string; time: string}[]>([]);

  useEffect(() => { isCameraOnRef.current = isCameraOn; }, [isCameraOn]);

  // ── Camera ─────────────────────────────────────────────────────────────────
  const stopCamera = useCallback((silent = false) => {
    streamRef.current?.getTracks().forEach(t => t.stop());
    streamRef.current = null;
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.srcObject = null;
    }
    setIsCameraOn(false);
    setFps(0);
    setDetectionsCount(0);
    setCountdown(null);
    isCameraOnRef.current = false;
    const canvas = canvasRef.current;
    if (canvas) canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
    if (!silent) setSessionDone(true);
  }, []);

  const startCamera = useCallback(async () => {
    try {
      const ms = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' }
      });
      if (videoRef.current) {
        videoRef.current.srcObject = ms;
        await videoRef.current.play().catch(() => {});
      }
      streamRef.current = ms;
      setIsCameraOn(true);
      setSessionDone(false);
      verifiedThisSession.current.clear();
      setPresentNames([]);
      setCountdown(SESSION_DURATION);   // start the countdown
    } catch {
      alert('Camera access denied. Please allow camera permissions and try again.');
    }
  }, []);

  // ── Countdown timer — auto-closes camera when it hits 0 ───────────────────
  useEffect(() => {
    if (countdown === null) return;
    if (countdown <= 0) {
      stopCamera(false);   // silent=false → show session done
      return;
    }
    const t = setTimeout(() => setCountdown(c => (c !== null ? c - 1 : null)), 1000);
    return () => clearTimeout(t);
  }, [countdown, stopCamera]);

  // ── WebSocket + frame sender ───────────────────────────────────────────────
  useEffect(() => {
    let ws: WebSocket;
    let interval: ReturnType<typeof setInterval>;
    let reconnectTimer: ReturnType<typeof setTimeout>;

    const connect = () => {
      ws = new WebSocket('ws://127.0.0.1:8000/api/stream');
      wsRef.current = ws;
      setWsStatus('connecting');

      ws.onopen  = () => setWsStatus('open');
      ws.onerror = (e) => console.error('[WS] error', e);
      ws.onclose = () => {
        setWsStatus('closed');
        reconnectTimer = setTimeout(connect, 3000);
      };

      ws.onmessage = (event) => {
        if (!isCameraOnRef.current) return;

        const data = JSON.parse(event.data);
        setFps(data.fps ?? 0);
        setDetectionsCount(data.detections?.length ?? 0);

        const newAlerts: any[] = [];
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');

        if (canvas && ctx) {
          canvas.width  = canvas.offsetWidth  || 800;
          canvas.height = canvas.offsetHeight || 450;
          ctx.clearRect(0, 0, canvas.width, canvas.height);

          (data.detections ?? []).forEach((det: any) => {
            const [x, y, w, h] = det.bbox;
            const mx = canvas.width - x - w;  // mirror

            let color = '#3b82f6'; // analyzing
            let label = 'ANALYZING…';
            let health = 40;

            const isVerified =
              det.name !== 'Analyzing...' &&
              det.name !== 'Unknown' &&
              det.name !== 'Unknown Person';

            if (isVerified) {
              color  = '#10b981';
              label  = 'VERIFIED';
              health = 100;

              // Record verified name for session summary
              if (!verifiedThisSession.current.has(det.name)) {
                verifiedThisSession.current.add(det.name);
                setPresentNames(prev => [...new Set([...prev, det.name])]);
                const toast = { name: det.name, time: new Date().toLocaleTimeString() };
                setToasts(prev => [toast, ...prev].slice(0, 4));
                setTimeout(() => setToasts(prev => prev.filter(t => t !== toast)), 5000);
              }
            } else if (det.name === 'Unknown Person') {
              color  = '#f59e0b';
              label  = 'UNKNOWN';
              health = 60;
            }

            if (det.spoof_status === 'spoof') {
              color  = '#ef4444';
              label  = 'SPOOF';
              health = 10;
              newAlerts.push({ name: det.name, time: new Date().toLocaleTimeString(), type: 'Anti-Spoof Alert' });
            }

            // Box
            ctx.strokeStyle = color;
            ctx.lineWidth   = 3;
            ctx.strokeRect(mx, y, w, h);

            // Corner accents
            const cs = Math.min(w, h) * 0.18;
            ctx.lineWidth = 4;
            ctx.strokeStyle = color;
            [[mx, y, 1, 1], [mx+w, y, -1, 1], [mx, y+h, 1, -1], [mx+w, y+h, -1, -1]].forEach(([cx2, cy2, dx, dy]) => {
              ctx.beginPath();
              ctx.moveTo(cx2 + dx * cs, cy2);
              ctx.lineTo(cx2, cy2);
              ctx.lineTo(cx2, cy2 + dy * cs);
              ctx.stroke();
            });

            // Health bar
            ctx.fillStyle = 'rgba(0,0,0,0.5)';
            ctx.fillRect(mx, y - 12, w, 5);
            ctx.fillStyle = color;
            ctx.fillRect(mx, y - 12, (w * health) / 100, 5);

            // Labels
            ctx.font = 'bold 12px Inter, sans-serif';
            ctx.fillStyle = color;
            ctx.fillText(label, mx, y - 20);
            ctx.font = 'bold 16px Inter, sans-serif';
            ctx.fillStyle = 'white';
            ctx.fillText(det.name, mx, y - 4);
          });
        }

        if (newAlerts.length > 0) setAlerts(prev => [...newAlerts, ...prev].slice(0, 5));
      };
    };

    connect();

    // Frame sender — sends every 100ms (~10fps)
    interval = setInterval(() => {
      const video = videoRef.current;
      if (
        wsRef.current?.readyState === WebSocket.OPEN &&
        video && isCameraOnRef.current &&
        video.readyState >= 2
      ) {
        const tmp = document.createElement('canvas');
        tmp.width  = 400;
        tmp.height = 300;
        const ctx = tmp.getContext('2d');
        if (ctx) {
          ctx.drawImage(video, 0, 0, tmp.width, tmp.height);
          wsRef.current!.send(tmp.toDataURL('image/jpeg', 0.85));
        }
      }
    }, 100);

    return () => {
      clearInterval(interval);
      clearTimeout(reconnectTimer);
      ws?.close();
      streamRef.current?.getTracks().forEach(t => t.stop());
    };
  }, []);

  // ── Helpers ────────────────────────────────────────────────────────────────
  const wsColor =
    wsStatus === 'open'       ? 'bg-emerald-500' :
    wsStatus === 'connecting' ? 'bg-amber-400'   : 'bg-red-500';

  const countdownPct = countdown !== null ? (countdown / SESSION_DURATION) * 100 : 0;
  const countdownColor =
    (countdown ?? 0) > 5  ? '#10b981' :
    (countdown ?? 0) > 2  ? '#f59e0b' : '#ef4444';

  return (
    <div className="space-y-6 animate-in fade-in duration-500">

      {/* Header */}
      <div className="flex justify-between items-center flex-wrap gap-4">
        <div>
          <h2 className="text-3xl font-black text-glow">Intelligence Control</h2>
          <p className="opacity-50 text-sm flex items-center gap-2 mt-1">
            <Activity size={14} className="text-primary" />
            Auto Attendance — {SESSION_DURATION}s scan session
          </p>
        </div>
        <div className="flex items-center gap-3">
          {/* WS pill */}
          <div className="glass-card px-3 py-1.5 rounded-xl flex items-center gap-2 text-[10px] font-bold opacity-70">
            <div className={`w-1.5 h-1.5 rounded-full animate-pulse ${wsColor}`} />
            {wsStatus === 'open' ? 'WS LIVE' : wsStatus === 'connecting' ? 'CONNECTING' : 'OFFLINE'}
          </div>
          <div className="glass-card px-4 py-2 rounded-2xl flex items-center gap-2">
            <Cpu size={16} className="text-primary" />
            <span className="text-sm font-bold">{fps} <span className="opacity-50 font-normal text-xs">FPS</span></span>
          </div>

          {/* Main button */}
          {!isCameraOn ? (
            <button
              onClick={startCamera}
              className="flex items-center gap-2 px-7 py-2.5 rounded-2xl font-bold bg-primary text-white shadow-lg shadow-primary/30 hover:scale-105 transition-all"
            >
              <Video size={18} />
              Start {SESSION_DURATION}s Scan
            </button>
          ) : (
            <button
              onClick={() => stopCamera(false)}
              className="flex items-center gap-2 px-7 py-2.5 rounded-2xl font-bold bg-red-500 text-white shadow-lg shadow-red-500/30 hover:scale-105 transition-all"
            >
              <Timer size={18} />
              Stop Early
            </button>
          )}
        </div>
      </div>

      {/* Countdown bar */}
      {isCameraOn && countdown !== null && (
        <div className="glass-card rounded-2xl p-4 flex items-center gap-4">
          <Timer size={20} style={{ color: countdownColor }} className="shrink-0" />
          <div className="flex-1">
            <div className="flex justify-between text-xs font-bold mb-2 opacity-70">
              <span>SCANNING — Auto-closes in</span>
              <span style={{ color: countdownColor }} className="text-lg font-black">{countdown}s</span>
            </div>
            <div className="h-2 bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-1000"
                style={{ width: `${countdownPct}%`, backgroundColor: countdownColor }}
              />
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs font-bold opacity-50">DETECTED</p>
            <p className="text-xl font-black" style={{ color: countdownColor }}>{detectionsCount}</p>
          </div>
        </div>
      )}

      {/* Session Done Summary */}
      {sessionDone && !isCameraOn && (
        <div className="glass-card rounded-2xl p-5 border border-emerald-500/20 bg-emerald-500/5">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-emerald-500/20 rounded-xl"><CheckCircle2 size={22} className="text-emerald-400" /></div>
            <div>
              <h3 className="font-black text-emerald-400">Session Complete</h3>
              <p className="text-xs opacity-60">{presentNames.length} student(s) marked present — Dashboard updated</p>
            </div>
          </div>
          {presentNames.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {presentNames.map(name => (
                <span key={name} className="px-3 py-1.5 bg-emerald-500/20 text-emerald-300 rounded-xl text-xs font-bold border border-emerald-500/30">
                  ✓ {name}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-sm opacity-50">No registered faces were detected. Try again or re-register students.</p>
          )}
          <button
            onClick={startCamera}
            className="mt-4 text-xs font-bold text-primary hover:underline"
          >
            ↺ Run another scan
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">

        {/* Video panel */}
        <div className="lg:col-span-3 relative glass-card rounded-[2rem] overflow-hidden aspect-video">
          <video
            ref={videoRef} autoPlay muted playsInline
            className={`w-full h-full object-cover scale-x-[-1] transition-opacity duration-700 ${isCameraOn ? 'opacity-90' : 'opacity-0'}`}
          />
          <canvas
            ref={canvasRef} width={800} height={450}
            className="absolute top-0 left-0 w-full h-full pointer-events-none z-10"
          />

          {/* Standby overlay */}
          {!isCameraOn && (
            <div
              onClick={startCamera}
              className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/50 backdrop-blur-sm cursor-pointer hover:bg-slate-900/40 transition-all group"
            >
              <div className="p-8 bg-white/5 rounded-3xl border border-white/10 group-hover:border-primary/40 group-hover:scale-105 transition-all">
                <Video size={56} className="text-white opacity-30 group-hover:opacity-70 transition-opacity" />
              </div>
              <p className="mt-5 font-black text-lg opacity-40 group-hover:opacity-80 tracking-widest uppercase transition-opacity">
                Click to Start {SESSION_DURATION}s Scan
              </p>
              <p className="mt-1 text-xs opacity-20 group-hover:opacity-50 transition-opacity">
                Camera opens → scans for {SESSION_DURATION}s → closes automatically → dashboard updates
              </p>
            </div>
          )}

          {/* Live HUD */}
          {isCameraOn && (
            <div className="absolute bottom-6 left-6 z-20 flex gap-3 flex-wrap">
              <div className="glass-card bg-black/40 px-3 py-1.5 rounded-xl text-[10px] font-bold text-emerald-400 flex items-center gap-2">
                <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                SCANNING
              </div>
              <div className="glass-card bg-black/40 px-3 py-1.5 rounded-xl text-[10px] font-bold text-primary/80">
                FACES: {detectionsCount}
              </div>
              {presentNames.length > 0 && (
                <div className="glass-card bg-black/40 px-3 py-1.5 rounded-xl text-[10px] font-bold text-emerald-400 flex items-center gap-1.5">
                  <Users size={10} />
                  VERIFIED: {presentNames.length}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Side panels */}
        <div className="space-y-4">

          {/* Who's been verified this session */}
          <div className="glass-card p-5 rounded-3xl border-emerald-500/10" style={{ minHeight: '200px' }}>
            <h3 className="text-xs font-bold flex items-center gap-2 text-emerald-400 mb-3">
              <CheckCircle2 size={14} /> Present This Session
            </h3>
            {presentNames.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-32 opacity-20">
                <Users size={32} className="mb-2" />
                <p className="text-[10px] font-bold uppercase tracking-tight">No verifications yet</p>
              </div>
            ) : (
              <div className="space-y-2">
                {presentNames.map(name => (
                  <div key={name} className="flex items-center gap-2 p-2 bg-emerald-500/10 rounded-xl border border-emerald-500/20">
                    <div className="w-2 h-2 bg-emerald-500 rounded-full" />
                    <span className="text-xs font-bold text-emerald-300">{name}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Security Audit */}
          <div className="glass-card p-5 rounded-3xl border-red-500/10">
            <h3 className="text-xs font-bold flex items-center gap-2 text-red-400 mb-3">
              <ShieldAlert size={14} /> Security Audit
            </h3>
            {alerts.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-20 opacity-20">
                <ShieldAlert size={28} className="mb-1" />
                <p className="text-[10px] font-bold uppercase">Passive Scan</p>
              </div>
            ) : (
              <div className="space-y-2">
                {alerts.slice(0, 3).map((a, i) => (
                  <div key={i} className="p-2 bg-red-500/5 border border-red-500/20 rounded-xl">
                    <div className="flex justify-between mb-1">
                      <span className="text-[9px] font-black text-red-500">{a.type}</span>
                      <span className="text-[9px] opacity-40">{a.time}</span>
                    </div>
                    <p className="text-[10px] font-bold">{a.name}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Verified toasts — bottom left */}
      <div className="fixed bottom-8 left-8 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map((t, i) => (
          <div key={i} className="glass-card bg-emerald-600 text-white px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-3 animate-in slide-in-from-bottom border-none pointer-events-auto">
            <div className="bg-white/20 p-1.5 rounded-lg"><CheckCircle2 size={18} /></div>
            <div>
              <p className="font-black text-sm">Attendance Marked!</p>
              <p className="text-xs opacity-80">{t.name} — {t.time}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Spoof toast — bottom right */}
      <div className="fixed bottom-8 right-8 z-50 flex flex-col gap-2 pointer-events-none">
        {alerts.slice(0, 1).map((a, i) => (
          <div key={i} className="glass-card bg-red-600 text-white p-4 rounded-2xl shadow-2xl flex items-center gap-4 animate-in slide-in-from-bottom border-none pointer-events-auto">
            <div className="bg-white/20 p-2 rounded-xl"><AlertCircle size={22} /></div>
            <div>
              <p className="font-black text-sm uppercase">Spoof Blocked</p>
              <p className="text-xs opacity-80">{a.name}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default LiveMonitor;

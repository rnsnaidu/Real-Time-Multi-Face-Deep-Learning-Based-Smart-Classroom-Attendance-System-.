import { useEffect, useRef, useState, useCallback } from 'react';
import { Video, ShieldAlert, Cpu, Activity, AlertCircle, CheckCircle2, Timer, Users, Zap, Hand, Clock, PowerOff } from 'lucide-react';

const MANUAL_SCAN_DURATION = 60; // seconds for manual mode
const AUTO_SCAN_DURATION   = 60; // seconds for auto mode scan per period
const AUTO_DELAY_MINUTES   = 0;  // Start exactly at the scheduled time

const API_BASE = "http://localhost:8000/api";

type Period = { id: number; name: string; start_time?: string; end_time?: string };

const LiveMonitor = () => {
  const videoRef   = useRef<HTMLVideoElement>(null);
  const canvasRef  = useRef<HTMLCanvasElement>(null);
  const streamRef  = useRef<MediaStream | null>(null);
  const wsRef      = useRef<WebSocket | null>(null);
  const isCameraOnRef = useRef(false);
  const verifiedThisSession = useRef<Set<string>>(new Set());
  const autoTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const [isCameraOn,    setIsCameraOn]    = useState(false);
  const [fps,           setFps]           = useState(0);
  const [detectionsCount, setDetectionsCount] = useState(0);
  const [wsStatus,      setWsStatus]      = useState<'connecting'|'open'|'closed'>('connecting');
  const [countdown,     setCountdown]     = useState<number | null>(null); // null = not running
  const [sessionDuration, setSessionDuration] = useState(MANUAL_SCAN_DURATION);
  const [sessionDone,   setSessionDone]   = useState(false);
  const [presentNames,  setPresentNames]  = useState<string[]>([]);   // confirmed this session
  const [alerts,        setAlerts]        = useState<any[]>([]);
  const [toasts,        setToasts]        = useState<{name: string; time: string}[]>([]);

  // Mode state
  const [activeMode,    setActiveMode]    = useState<'idle' | 'manual' | 'auto'>('idle');
  const [periods,       setPeriods]       = useState<Period[]>([]);
  const [, setSelectedPeriod] = useState<Period | null>(null);
  const [showPeriodPicker, setShowPeriodPicker] = useState(false);
  const [currentScanPeriod, setCurrentScanPeriod] = useState<Period | null>(null);

  // Auto mode state
  const [autoModeActive, setAutoModeActive] = useState(() => localStorage.getItem('autoModeActive') === 'true');
  const [autoSchedule,   setAutoSchedule]   = useState<{ period: Period; triggerTime: string; status: 'pending' | 'scanning' | 'done' }[]>([]);
  const [, setAutoCurrentIdx] = useState(-1);

  useEffect(() => { isCameraOnRef.current = isCameraOn; }, [isCameraOn]);

  // ── Fetch periods ─────────────────────────────────────────────────────────
  useEffect(() => {
    fetch(`${API_BASE}/periods`)
      .then(r => r.json())
      .then(data => setPeriods(data))
      .catch(err => console.error("Failed to fetch periods:", err));
  }, []);

  // ── Camera ─────────────────────────────────────────────────────────────────
  const stopCamera = useCallback((silent = false) => {
    // ■ Tell backend to freeze attendance — no more marking after this
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ cmd: 'STOP_SCAN' }));
    }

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

  const startCamera = useCallback(async (duration: number, period?: Period | null) => {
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
      setSessionDuration(duration);
      setCountdown(duration);
      if (period) setCurrentScanPeriod(period);

      // ▶ Tell the backend to start a fresh, isolated scan session with period info
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({
          cmd: 'START_SCAN',
          period_id: period?.id ?? null,
          period_name: period?.name ?? null
        }));
      }
    } catch {
      alert('Camera access denied. Please allow camera permissions and try again.');
    }
  }, []);

  // ── Manual Mode handler ────────────────────────────────────────────────────
  const handleManualMode = () => {
    setShowPeriodPicker(true);
  };

  const startManualScan = (period: Period) => {
    setShowPeriodPicker(false);
    setSelectedPeriod(period);
    setCurrentScanPeriod(period);
    setActiveMode('manual');
    startCamera(MANUAL_SCAN_DURATION, period);
  };

  // ── Auto Mode handler ─────────────────────────────────────────────────────
  const startAutoMode = () => {
    const periodsWithTime = periods.filter(p => p.start_time);
    if (periodsWithTime.length === 0) {
      alert('No periods with start times configured. Please set period timings in Settings first.');
      return;
    }

    setAutoModeActive(true);
    localStorage.setItem('autoModeActive', 'true');
    setActiveMode('auto');
    setSessionDone(false);

    // Build schedule
    const now = new Date();
    const schedule: typeof autoSchedule = [];
    const timers: ReturnType<typeof setTimeout>[] = [];

    periodsWithTime.forEach((period, idx) => {
      if (!period.start_time) return;

      const [hours, minutes] = period.start_time.split(':').map(Number);
      const triggerDate = new Date(now);
      triggerDate.setHours(hours, minutes, 0, 0); // Start at exact time

      const triggerTimeStr = triggerDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const msUntilTrigger = triggerDate.getTime() - now.getTime();

      // If period just started (within last 30 minutes) OR is in the future
      const isCurrentlyActiveWindow = msUntilTrigger <= 0 && msUntilTrigger > -30 * 60 * 1000;
      const isFuture = msUntilTrigger > 0;

      schedule.push({
        period,
        triggerTime: triggerTimeStr,
        status: isFuture ? 'pending' : (isCurrentlyActiveWindow ? 'pending' : 'done')
      });

      if (isFuture) {
        const timer = setTimeout(() => {
          triggerAutoScan(period, idx);
        }, msUntilTrigger);
        timers.push(timer);
      } else if (isCurrentlyActiveWindow) {
        // TRIGGER IMMEDIATELY if we just turned on Auto Mode during a class
        const timer = setTimeout(() => {
          triggerAutoScan(period, idx);
        }, 1000); // 1s delay to let UI update
        timers.push(timer);
      }
    });

    autoTimersRef.current = timers;
    setAutoSchedule(schedule);
  };

  // On mount, if auto mode was active, restart it
  useEffect(() => {
    if (autoModeActive && periods.length > 0) {
      startAutoMode();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [periods.length]); // Wait for periods to load

  const triggerAutoScan = (period: Period, idx: number) => {
    setAutoSchedule(prev => prev.map((s, i) =>
      i === idx ? { ...s, status: 'scanning' } : s
    ));
    setAutoCurrentIdx(idx);
    setCurrentScanPeriod(period);
    startCamera(AUTO_SCAN_DURATION, period);

    // After scan completes, mark as done
    setTimeout(() => {
      setAutoSchedule(prev => prev.map((s, i) =>
        i === idx ? { ...s, status: 'done' } : s
      ));
    }, (AUTO_SCAN_DURATION + 2) * 1000);
  };

  const stopAutoMode = () => {
    // Clear all pending timers
    autoTimersRef.current.forEach(t => clearTimeout(t));
    autoTimersRef.current = [];
    setAutoModeActive(false);
    localStorage.removeItem('autoModeActive');
    setAutoSchedule([]);
    setAutoCurrentIdx(-1);
    setActiveMode('idle');
    if (isCameraOn) stopCamera(false);
  };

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

        let data: any;
        try {
          data = JSON.parse(event.data);
        } catch {
          return;
        }

        // Handle server control acks (scan_started / scan_stopped events)
        if (data.event) return;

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
        // High-Resolution Group Scan: 1280x960 provides enough detail for seats at the back
        tmp.width  = 1280;
        tmp.height = 960;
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

  // Cleanup auto-mode timers on unmount
  useEffect(() => {
    return () => {
      autoTimersRef.current.forEach(t => clearTimeout(t));
    };
  }, []);

  // ── Helpers ────────────────────────────────────────────────────────────────
  const wsColor =
    wsStatus === 'open'       ? 'bg-emerald-500' :
    wsStatus === 'connecting' ? 'bg-amber-400'   : 'bg-red-500';

  const countdownPct = countdown !== null ? (countdown / sessionDuration) * 100 : 0;
  const countdownColor =
    (countdown ?? 0) > 10  ? '#10b981' :
    (countdown ?? 0) > 5  ? '#f59e0b' : '#ef4444';

  const modeLabel = activeMode === 'auto' ? 'AUTO MODE' : activeMode === 'manual' ? 'MANUAL MODE' : 'Attendance';

  return (
    <div className="space-y-6 animate-in fade-in duration-500">

      {/* Header */}
      <div className="flex justify-between items-center flex-wrap gap-4">
        <div>
          <h2 className="text-3xl font-black text-glow">Intelligence Control</h2>
          <p className="opacity-50 text-sm flex items-center gap-2 mt-1">
            <Activity size={14} className="text-primary" />
            {modeLabel} — {activeMode === 'auto' ? 'Scheduled scans' : `${sessionDuration}s scan session`}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {/* WS pill */}
          <div className="glass-card px-4 py-2 rounded-2xl flex items-center gap-3 text-[10px] font-black border-white/5 bg-white/5">
            <div className={`w-2 h-2 rounded-full animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.8)] ${wsColor}`} />
            {wsStatus === 'open' ? 'WS NEURAL LINK ACTIVE' : wsStatus === 'connecting' ? 'SYNCING...' : 'LINK OFFLINE'}
          </div>
          <div className="glass-card px-4 py-2 rounded-2xl flex items-center gap-2 border-white/5 bg-white/5 group">
            <Cpu size={18} className="text-primary group-hover:rotate-12 transition-transform" />
            <span className="text-sm font-black text-white">{fps} <span className="opacity-40 font-bold text-xs uppercase tracking-tighter">fps</span></span>
          </div>

          {/* Mode buttons */}
          {!isCameraOn ? (
            <div className="flex items-center gap-2">
              {/* Auto Mode Button */}
              {!autoModeActive ? (
                <button
                  onClick={startAutoMode}
                  className="flex items-center gap-2 px-6 py-3 rounded-2xl font-black bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-xl shadow-purple-500/30 hover:scale-105 active:scale-95 transition-all text-sm uppercase tracking-widest border border-purple-400/20"
                >
                  <Zap size={18} />
                  Auto Mode
                </button>
              ) : (
                <button
                  onClick={stopAutoMode}
                  className="flex items-center gap-2 px-6 py-3 rounded-2xl font-black bg-red-500/10 text-red-400 border border-red-500/20 shadow-xl shadow-red-500/10 hover:bg-red-500 hover:text-white transition-all text-sm uppercase tracking-widest"
                >
                  <PowerOff size={18} />
                  Stop Auto
                </button>
              )}

              {/* Manual Mode Button */}
              <button
                onClick={handleManualMode}
                disabled={autoModeActive}
                className="flex items-center gap-2 px-6 py-3 rounded-2xl font-black bg-primary text-white shadow-xl shadow-primary/40 hover:scale-105 active:scale-95 transition-all text-sm uppercase tracking-widest disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:scale-100"
              >
                <Hand size={18} />
                Manual Mode
              </button>
            </div>
          ) : (
            <button
              onClick={() => {
                stopCamera(false);
                if (!autoModeActive) setActiveMode('idle');
              }}
              className="flex items-center gap-2 px-8 py-3 rounded-2xl font-black bg-red-500/10 text-red-500 border border-red-500/20 shadow-xl shadow-red-500/10 hover:bg-red-500 hover:text-white transition-all text-sm uppercase tracking-widest"
            >
              <Timer size={18} />
              Abort Session
            </button>
          )}
        </div>
      </div>

      {/* Period Picker Modal — Manual Mode */}
      {showPeriodPicker && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="glass-card bg-slate-900/95 rounded-[2rem] border border-white/10 p-8 w-full max-w-md shadow-2xl">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-3 bg-primary/20 rounded-2xl">
                <Clock size={24} className="text-primary" />
              </div>
              <div>
                <h3 className="text-lg font-black text-white">Select Period</h3>
                <p className="text-xs opacity-50">Choose the period for manual attendance capture</p>
              </div>
            </div>

            <div className="space-y-2 max-h-[350px] overflow-y-auto pr-2">
              {periods.length === 0 ? (
                <p className="text-center text-sm opacity-40 py-8">No periods configured. Add periods in Settings.</p>
              ) : (
                periods.map(p => (
                  <button
                    key={p.id}
                    onClick={() => startManualScan(p)}
                    className="w-full flex items-center justify-between p-4 rounded-2xl border border-white/10 bg-white/5 hover:bg-primary/10 hover:border-primary/30 transition-all group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-3 h-3 rounded-full bg-primary/40 group-hover:bg-primary group-hover:shadow-[0_0_8px_rgba(var(--primary-rgb),0.6)] transition-all" />
                      <span className="font-bold text-white">{p.name}</span>
                    </div>
                    {p.start_time && (
                      <span className="text-xs opacity-40 font-bold">{p.start_time}</span>
                    )}
                  </button>
                ))
              )}
            </div>

            <button
              onClick={() => setShowPeriodPicker(false)}
              className="mt-6 w-full py-3 rounded-2xl border border-white/10 text-sm font-bold opacity-50 hover:opacity-100 hover:bg-white/5 transition-all"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Auto Mode Schedule Panel */}
      {autoModeActive && !isCameraOn && autoSchedule.length > 0 && (
        <div className="glass-card rounded-2xl p-5 border border-purple-500/20 bg-purple-500/5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-500/20 rounded-xl">
                <Zap size={20} className="text-purple-400 animate-pulse" />
              </div>
              <div>
                <h3 className="font-black text-purple-400">Auto Mode Active</h3>
                <p className="text-xs opacity-50">Scans start {AUTO_DELAY_MINUTES} min after each period begins ({AUTO_SCAN_DURATION}s scan)</p>
              </div>
            </div>
            <button
              onClick={stopAutoMode}
              className="px-4 py-2 rounded-xl text-xs font-bold text-red-400 border border-red-500/20 hover:bg-red-500/10 transition-all"
            >
              Stop Auto Mode
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {autoSchedule.map((s) => (
              <div
                key={s.period.id}
                className={`p-3 rounded-xl border transition-all ${
                  s.status === 'scanning'
                    ? 'border-emerald-500/40 bg-emerald-500/10 shadow-lg shadow-emerald-500/10'
                    : s.status === 'done'
                    ? 'border-white/5 bg-white/5 opacity-50'
                    : 'border-purple-500/20 bg-purple-500/5'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-black">{s.period.name}</span>
                  <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                    s.status === 'scanning' ? 'bg-emerald-500/20 text-emerald-400' :
                    s.status === 'done' ? 'bg-white/10 text-white/40' :
                    'bg-purple-500/20 text-purple-400'
                  }`}>
                    {s.status === 'scanning' ? '● SCANNING' : s.status === 'done' ? '✓ DONE' : '⏱ PENDING'}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-[10px] opacity-40">
                  <Clock size={10} />
                  <span>Scan at {s.triggerTime}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Countdown bar */}
      {isCameraOn && countdown !== null && (
        <div className="glass-card rounded-2xl p-4 flex items-center gap-4">
          <Activity size={20} className="text-primary animate-pulse shrink-0" />
          <div className="flex-1">
            <div className="flex justify-between text-xs font-bold mb-2 opacity-70">
              <span className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                {activeMode === 'auto' ? 'AUTO SCANNING' : 'MANUAL SCANNING'} — {currentScanPeriod?.name ?? 'Processing Entire Class'}
              </span>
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
            <p className="text-xs font-bold opacity-50">CLASS SIZE</p>
            <p className="text-xl font-black text-primary">{detectionsCount}</p>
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
              <p className="text-xs opacity-60">
                {presentNames.length} student(s) marked present
                {currentScanPeriod ? ` for ${currentScanPeriod.name}` : ''} — Dashboard updated
              </p>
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
          {!autoModeActive && (
            <button
              onClick={handleManualMode}
              className="mt-4 text-xs font-bold text-primary hover:underline"
            >
              ↺ Run another scan
            </button>
          )}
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
              onClick={handleManualMode}
              className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/50 backdrop-blur-sm cursor-pointer hover:bg-slate-900/40 transition-all group"
            >
              <div className="p-8 bg-white/5 rounded-3xl border border-white/10 group-hover:border-primary/40 group-hover:scale-105 transition-all">
                <Video size={56} className="text-white opacity-30 group-hover:opacity-70 transition-opacity" />
              </div>
              <p className="mt-5 font-black text-lg opacity-40 group-hover:opacity-80 tracking-widest uppercase transition-opacity">
                Click for Manual Mode
              </p>
              <p className="mt-1 text-xs opacity-20 group-hover:opacity-50 transition-opacity">
                Select period → scans for {MANUAL_SCAN_DURATION}s → closes automatically → dashboard updates
              </p>
            </div>
          )}

          {/* Live HUD */}
          {isCameraOn && (
            <div className="absolute bottom-6 left-6 z-20 flex gap-3 flex-wrap">
              <div className={`glass-card bg-black/40 px-3 py-1.5 rounded-xl text-[10px] font-bold flex items-center gap-2 ${
                activeMode === 'auto' ? 'text-purple-400' : 'text-emerald-400'
              }`}>
                <div className={`w-1.5 h-1.5 rounded-full animate-pulse ${
                  activeMode === 'auto' ? 'bg-purple-500' : 'bg-emerald-500'
                }`} />
                {activeMode === 'auto' ? 'AUTO SCANNING' : 'MANUAL SCANNING'}
              </div>
              {currentScanPeriod && (
                <div className="glass-card bg-black/40 px-3 py-1.5 rounded-xl text-[10px] font-bold text-primary/80 flex items-center gap-1.5">
                  <Clock size={10} />
                  {currentScanPeriod.name}
                </div>
              )}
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

import { useState } from 'react';
import { Bell, Moon, Sun, ShieldAlert, CheckCircle, Info, X } from 'lucide-react';

interface HeaderProps {
  darkMode: boolean;
  setDarkMode: (value: boolean) => void;
}

const Header = ({ darkMode, setDarkMode }: HeaderProps) => {
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState([
    { id: 1, type: 'alert', title: 'Spoof Attempt', message: 'Unknown person detected with photo attack', time: '2 min ago', read: false },
    { id: 2, type: 'success', title: 'Attendance Complete', message: 'Period 4 attendance report generated', time: '1 hour ago', read: true },
    { id: 3, type: 'info', title: 'System Update', message: 'AI Model ArcFace-V2 successfully deployed', time: '5 hours ago', read: true },
  ]);

  const toggleNotifications = () => {
    setShowNotifications(!showNotifications);
  };

  const markAllAsRead = () => {
    setNotifications(notifications.map(n => ({ ...n, read: true })));
  };

  const removeNotification = (id: number) => {
    setNotifications(notifications.filter(n => n.id !== id));
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <header className="h-16 bg-panel border-b border-border flex items-center justify-between px-6 transition-colors duration-300 relative z-50">
      <div>
      </div>
      <div className="flex items-center space-x-4">
        <div className="relative">
          <button 
            onClick={toggleNotifications}
            className={`p-2 rounded-full hover:bg-[var(--border)] transition-colors relative ${showNotifications ? 'bg-[var(--border)]' : ''}`}
          >
            <Bell size={20} />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-panel animate-pulse"></span>
            )}
          </button>

          {/* Notifications Dropdown */}
          {showNotifications && (
            <>
              <div 
                className="fixed inset-0 z-0" 
                onClick={() => setShowNotifications(false)}
              ></div>
              <div className="absolute top-full right-0 mt-2 w-80 glass-card rounded-2xl shadow-2xl border border-white/10 overflow-hidden z-10 animate-in fade-in zoom-in duration-200">
                <div className="p-4 border-b border-white/5 flex justify-between items-center bg-white/5">
                  <h3 className="font-bold text-sm">Notifications</h3>
                  <button 
                    onClick={markAllAsRead}
                    className="text-[10px] uppercase font-black tracking-widest text-primary hover:opacity-80"
                  >
                    Mark all read
                  </button>
                </div>
                <div className="max-h-96 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <div className="p-10 text-center opacity-30 text-xs font-bold uppercase">No new alerts</div>
                  ) : (
                    notifications.map((n) => (
                      <div 
                        key={n.id} 
                        className={`p-4 border-b border-white/5 hover:bg-white/5 transition-colors relative group ${!n.read ? 'bg-primary/5' : ''}`}
                      >
                        <div className="flex gap-3">
                          <div className={`mt-0.5 p-1.5 rounded-lg ${
                            n.type === 'alert' ? 'bg-red-500/20 text-red-500' : 
                            n.type === 'success' ? 'bg-emerald-500/20 text-emerald-500' : 
                            'bg-blue-500/20 text-blue-500'
                          }`}>
                            {n.type === 'alert' ? <ShieldAlert size={14} /> : 
                             n.type === 'success' ? <CheckCircle size={14} /> : 
                             <Info size={14} />}
                          </div>
                          <div className="flex-1">
                            <div className="flex justify-between items-start">
                              <p className="text-xs font-black uppercase tracking-tight">{n.title}</p>
                              <span className="text-[9px] opacity-40">{n.time}</span>
                            </div>
                            <p className="text-[11px] opacity-60 mt-0.5 leading-relaxed">{n.message}</p>
                          </div>
                        </div>
                        <button 
                          onClick={(e) => { e.stopPropagation(); removeNotification(n.id); }}
                          className="absolute top-2 right-2 p-1 opacity-0 group-hover:opacity-40 hover:!opacity-100 transition-opacity"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    ))
                  )}
                </div>
                <div className="p-3 bg-white/5 text-center border-t border-white/5">
                  <button className="text-[10px] font-bold opacity-40 hover:opacity-100 transition-opacity uppercase tracking-widest">
                    View all activities
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        <button
          onClick={() => setDarkMode(!darkMode)}
          className="p-2 rounded-full hover:bg-[var(--border)] transition-colors"
        >
          {darkMode ? <Sun size={20} /> : <Moon size={20} />}
        </button>
      </div>
    </header>
  );
};

export default Header;

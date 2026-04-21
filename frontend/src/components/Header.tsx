import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Bell, Moon, Sun, ShieldAlert, CheckCircle, Info, X, Menu, Search, ShieldCheck } from 'lucide-react';

interface HeaderProps {
  darkMode: boolean;
  setDarkMode: (value: boolean) => void;
  toggleSidebar?: () => void;
}

const Header = ({ darkMode, setDarkMode, toggleSidebar }: HeaderProps) => {
  const [showNotifications, setShowNotifications] = useState(false);
  const [selectedNotification, setSelectedNotification] = useState<any>(null);
  const [notifications, setNotifications] = useState([
    { 
      id: 1, 
      type: 'alert', 
      title: 'Spoof Attempt', 
      message: 'Unknown person detected with photo attack', 
      time: '2 min ago', 
      read: false,
      details: {
        location: 'Main Block - Entrance',
        confidence: '98.4%',
        method: '2D Printed Photo Attack',
        action: 'Access Denied & Logged',
        images: [
          'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=400&h=300',
          'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=400&h=300',
          'https://images.unsplash.com/photo-1552374196-c4e7ffc6e126?auto=format&fit=crop&q=80&w=400&h=300',
          'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=400&h=300'
        ]
      }
    },
    { 
      id: 2, 
      type: 'success', 
      title: 'Attendance Complete', 
      message: 'Period 4 attendance report generated', 
      time: '1 hour ago', 
      read: true,
      details: {
        summary: 'Total Students: 60 | Present: 58 | Absent: 2',
        period: 'Period 4 (AI & ML)',
        faculty: 'Dr. Sarah Wilson'
      }
    },
    { id: 3, type: 'info', title: 'System Update', message: 'AI Model ArcFace-V2 successfully deployed', time: '5 hours ago', read: true },
  ]);

  const [searchQuery, setSearchQuery] = useState('');

  const toggleNotifications = () => {
    setShowNotifications(!showNotifications);
  };

  const handleNotificationClick = (n: any) => {
    setSelectedNotification(n);
    setShowNotifications(false);
    setNotifications(notifications.map(item => 
      item.id === n.id ? { ...item, read: true } : item
    ));
  };

  const markAllAsRead = () => {
    setNotifications(notifications.map(n => ({ ...n, read: true })));
  };

  const removeNotification = (id: number) => {
    setNotifications(notifications.filter(n => n.id !== id));
  };

  const unreadCount = notifications.filter(n => !n.read).length;
  const location = useLocation();

  const getPageTitle = () => {
    const path = location.pathname;
    if (path.includes('dashboard')) return 'Intelligence Dashboard';
    if (path.includes('live')) return 'Neural Live Monitor';
    if (path.includes('students')) return 'Student Registry';
    if (path.includes('reports')) return 'Attendance Analytics';
    if (path.includes('settings')) return 'System Configuration';
    return 'Smart Attendance';
  };

  return (
    <>
      <header className="h-20 bg-panel/95 backdrop-blur-3xl border-b border-border flex items-center justify-between px-6 transition-all duration-300 sticky top-0 z-[100]">
      <div className="flex items-center gap-4">
        <button 
          onClick={toggleSidebar}
          className="lg:hidden p-2.5 hover:bg-black/5 dark:hover:bg-white/5 rounded-2xl transition-all active:scale-95 border border-border/50"
        >
          <Menu size={22} className="text-[var(--text-main)]" />
        </button>

        <div className="flex flex-col">
          <h2 className="text-sm font-black uppercase tracking-[0.2em] text-primary whitespace-nowrap hidden sm:block">
            {getPageTitle()}
          </h2>
          <div className="flex items-center gap-1.5 opacity-20 hidden sm:flex">
             <div className="w-1 h-1 bg-primary rounded-full" />
             <span className="text-[8px] font-bold uppercase tracking-widest">Main Node Active</span>
          </div>
        </div>
        
        <div className="w-[1px] h-8 bg-border/50 mx-2 hidden lg:block"></div>
        
        <div className="relative group hidden md:block">
          <Search className={`absolute left-3.5 top-1/2 -translate-y-1/2 transition-all duration-300 ${searchQuery ? 'text-primary scale-110' : 'text-[var(--text-main)] opacity-30 group-focus-within:opacity-100'}`} size={16} />
          <input 
            type="text" 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search analytics engine..." 
            className="bg-black/5 dark:bg-white/5 border border-border/50 rounded-2xl pl-11 pr-10 py-2.5 text-xs font-medium outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40 transition-all w-64 lg:w-96"
          />
          {searchQuery && (
            <button 
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 hover:bg-black/5 dark:hover:bg-white/10 rounded-full transition-colors"
            >
              <X size={12} className="opacity-50" />
            </button>
          )}
          {!searchQuery && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded border border-border/50 text-[10px] opacity-20 pointer-events-none font-black">
              /
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center space-x-2 md:space-x-4">
        <div className="hidden sm:flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-emerald-500/5 border border-emerald-500/10 text-[10px] font-black tracking-widest text-emerald-600 dark:text-emerald-400 uppercase">
          <ShieldCheck size={14} />
          <span>Secured</span>
        </div>

        <div className="relative">
          <button 
            onClick={toggleNotifications}
            className={`p-2.5 rounded-2xl hover:bg-black/5 dark:hover:bg-white/5 border border-border/50 transition-all relative group ${showNotifications ? 'bg-black/5 dark:bg-white/5 border-primary/40' : ''}`}
          >
            <Bell size={20} className="group-hover:rotate-12 transition-transform" />
            {unreadCount > 0 && (
              <span className="absolute top-2 right-2 w-2.5 h-2.5 bg-primary rounded-full border-2 border-[var(--panel)] shadow-[0_0_10px_var(--primary-glow)]"></span>
            )}
          </button>

          {/* Notifications Dropdown */}
          {showNotifications && (
            <>
              <div className="fixed inset-0 z-0" onClick={() => setShowNotifications(false)}></div>
              <div className="absolute top-full right-0 mt-4 w-80 glass-card rounded-[2rem] shadow-2xl border border-white/10 overflow-hidden z-[100] animate-in fade-in slide-in-from-top-2 duration-300">
                <div className="p-5 border-b border-white/5 flex justify-between items-center bg-white/5">
                  <h3 className="font-black text-xs uppercase tracking-widest">Neural Alerts</h3>
                  <button 
                    onClick={markAllAsRead}
                    className="text-[10px] uppercase font-black tracking-widest text-primary hover:opacity-80 transition-opacity"
                  >
                    Clear All
                  </button>
                </div>
                <div className="max-h-[24rem] overflow-y-auto custom-scrollbar">
                  {notifications.length === 0 ? (
                    <div className="p-10 text-center flex flex-col items-center opacity-30 py-16">
                      <Bell size={32} className="mb-2" />
                      <p className="text-[10px] font-black uppercase tracking-widest">No active alerts</p>
                    </div>
                  ) : (
                    notifications.map((n) => (
                      <div 
                        key={n.id} 
                        onClick={() => handleNotificationClick(n)}
                        className={`p-5 border-b border-white/5 hover:bg-white/5 transition-colors relative group cursor-pointer ${!n.read ? 'bg-primary/5' : ''}`}
                      >
                        <div className="flex gap-4">
                          <div className={`mt-0.5 p-2 rounded-xl shadow-lg ${
                            n.type === 'alert' ? 'bg-red-500/20 text-red-500 shadow-red-500/10' : 
                            n.type === 'success' ? 'bg-emerald-500/20 text-emerald-500 shadow-emerald-500/10' : 
                            'bg-blue-500/20 text-blue-500 shadow-blue-500/10'
                          }`}>
                            {n.type === 'alert' ? <ShieldAlert size={16} /> : 
                             n.type === 'success' ? <CheckCircle size={16} /> : 
                             <Info size={16} />}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex justify-between items-start mb-0.5">
                              <p className="text-[11px] font-black uppercase tracking-tighter truncate">{n.title}</p>
                              <span className="text-[9px] font-bold opacity-30">{n.time}</span>
                            </div>
                            <p className="text-[11px] opacity-50 leading-relaxed line-clamp-2">{n.message}</p>
                          </div>
                        </div>
                        <button 
                          onClick={(e) => { e.stopPropagation(); removeNotification(n.id); }}
                          className="absolute top-2 right-2 p-1.5 opacity-0 group-hover:opacity-100 bg-white/10 dark:bg-white/5 rounded-lg hover:bg-red-500/20 hover:text-red-500 transition-all"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    ))
                  )}
                </div>
                <div className="p-4 bg-white/5 text-center border-t border-white/5">
                  <button className="text-[10px] font-black opacity-40 hover:opacity-100 transition-opacity uppercase tracking-widest leading-none">
                    View Activity Log
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        <button
          onClick={() => setDarkMode(!darkMode)}
          className="p-2.5 rounded-2xl hover:bg-black/5 dark:hover:bg-white/5 border border-border/50 shadow-sm transition-all active:scale-95 group"
        >
          {darkMode ? (
            <Sun size={20} className="text-amber-400 group-hover:rotate-90 transition-transform duration-500" />
          ) : (
            <Moon size={20} className="text-primary group-hover:-rotate-12 transition-transform duration-500" />
          )}
        </button>
      </div>


    </header>
    
    {/* Selected Notification Detail Modal */}
    {selectedNotification && (
      <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-[9999] animate-in fade-in duration-300">
        <div 
          className="bg-panel w-full max-w-xl rounded-[2.5rem] border border-border shadow-2xl flex flex-col max-h-[90vh] m-4 animate-in zoom-in-95 duration-300 overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Modal Header */}
          <div className={`p-6 sm:p-8 border-b border-border flex justify-between items-center shrink-0 ${
            selectedNotification.type === 'alert' ? 'bg-red-500/10' : 
            selectedNotification.type === 'success' ? 'bg-emerald-500/10' : 'bg-blue-500/10'
          }`}>
            <div className="flex items-center gap-4">
              <div className={`p-3 rounded-2xl ${
                selectedNotification.type === 'alert' ? 'bg-red-500/20 text-red-500' : 
                selectedNotification.type === 'success' ? 'bg-emerald-500/20 text-emerald-500' : 'bg-blue-500/20 text-blue-500'
              }`}>
                {selectedNotification.type === 'alert' ? <ShieldAlert size={28} /> : 
                 selectedNotification.type === 'success' ? <CheckCircle size={28} /> : <Info size={28} />}
              </div>
              <div>
                <h3 className="text-xl sm:text-2xl font-black uppercase tracking-tighter text-glow">{selectedNotification.title}</h3>
                <p className="text-[10px] opacity-40 font-bold uppercase tracking-widest">{selectedNotification.time} • System Alert</p>
              </div>
            </div>
            <button 
              onClick={() => setSelectedNotification(null)} 
              className="p-2 hover:bg-black/5 dark:hover:bg-white/5 rounded-full transition-colors"
            >
              <X size={24} />
            </button>
          </div>
          
          {/* Modal Content */}
          <div className="p-6 sm:p-8 space-y-6 overflow-y-auto custom-scrollbar flex-1">
            <p className="text-lg font-bold leading-relaxed opacity-90">{selectedNotification.message}</p>
            
            {selectedNotification.details && (
              <div className="space-y-6">
                {selectedNotification.details.images && (
                  <div className="space-y-4">
                    <p className="text-[10px] font-black uppercase tracking-widest opacity-40">Spoof Capture Gallery (Hover to Enlarge)</p>
                    <div className="grid grid-cols-2 gap-4">
                      {selectedNotification.details.images.map((img: string, idx: number) => (
                        <div key={idx} className="relative group/img overflow-hidden rounded-2xl border border-border bg-black/20 aspect-video cursor-zoom-in shadow-lg hover:shadow-primary/20 transition-all duration-300">
                          <img 
                            src={img} 
                            alt={`Spoof Capture ${idx + 1}`} 
                            className="w-full h-full object-cover grayscale brightness-75 transition-all duration-700 group-hover/img:grayscale-0 group-hover/img:brightness-110 group-hover/img:rotate-1 group-hover/img:scale-125" 
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover/img:opacity-100 transition-opacity" />
                          <div className="absolute bottom-3 left-3 bg-red-600/90 text-white px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-widest opacity-0 group-hover/img:opacity-100 translate-y-2 group-hover/img:translate-y-0 transition-all duration-300">
                            Frame {idx + 1}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                
                {!selectedNotification.details.images && selectedNotification.type === 'alert' && selectedNotification.details.image && (
                  <div className="relative group/img rounded-2xl overflow-hidden border border-border shadow-xl aspect-video cursor-zoom-in">
                    <img 
                      src={selectedNotification.details.image} 
                      alt="Security Capture" 
                      className="w-full h-full object-cover grayscale brightness-75 transition-all duration-700 group-hover/img:grayscale-0 group-hover/img:brightness-100 group-hover/img:scale-110" 
                    />
                    <div className="absolute top-4 right-4 bg-red-600/90 text-white px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border border-white/20">
                      Identity Failed
                    </div>
                  </div>
                )}
                
                <div className="bg-black/5 dark:bg-white/5 border border-border p-4 rounded-2xl space-y-3">
                    {Object.entries(selectedNotification.details).map(([key, val]) => (
                      key !== 'image' && key !== 'images' && (
                        <div key={key} className="flex justify-between items-center text-sm border-b border-border/30 pb-2 last:border-0 last:pb-0">
                          <span className="opacity-40 uppercase font-black text-[10px] tracking-widest">{key}</span>
                          <span className="font-bold">{val as string}</span>
                        </div>
                      )
                    ))}
                </div>
              </div>
            )}
          </div>
          
          {/* Footer */}
          <div className="p-6 sm:p-8 border-t border-border shrink-0 bg-black/5 dark:bg-white/5">
            <button 
              onClick={() => setSelectedNotification(null)}
              className="w-full py-4 rounded-2xl bg-primary text-white font-black text-xs uppercase tracking-[0.2em] shadow-lg shadow-primary/20 hover:opacity-90 active:scale-[0.98] transition-all"
            >
              Acknowledge Alert
            </button>
          </div>
        </div>
      </div>
    )}
  </>
  );
};

export default Header;

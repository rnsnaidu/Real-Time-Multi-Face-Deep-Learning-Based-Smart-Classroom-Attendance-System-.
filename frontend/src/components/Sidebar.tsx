import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Video, Users, FileBarChart, Settings, LogOut } from 'lucide-react';

interface SidebarProps {
  onLogout: () => void;
  isOpen?: boolean;
  setIsOpen?: (open: boolean) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ onLogout, isOpen, setIsOpen }) => {
  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: <LayoutDashboard size={20} /> },
    { path: '/live', label: 'Live Monitor', icon: <Video size={20} /> },
    { path: '/students', label: 'Students', icon: <Users size={20} /> },
    { path: '/reports', label: 'Reports', icon: <FileBarChart size={20} /> },
    { path: '/settings', label: 'Settings', icon: <Settings size={20} /> },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-md z-[100] lg:hidden animate-in fade-in duration-300"
          onClick={() => setIsOpen?.(false)}
        />
      )}

      <aside className={`fixed lg:static inset-y-0 left-0 z-[101] w-72 bg-panel/90 backdrop-blur-3xl border-r border-border h-full flex flex-col transform transition-all duration-500 cubic-bezier(0.4, 0, 0.2, 1) ${
        isOpen ? 'translate-x-0 shadow-2xl shadow-primary/20' : '-translate-x-full lg:translate-x-0'
      }`}>
        <div className="p-8">
          <div className="flex items-center gap-4 mb-8">
            <div className="p-3 glass-card bg-primary/20 rounded-2xl group hover:rotate-12 transition-all duration-500 shadow-xl shadow-primary/10">
              <img src="/assets/scan_icon.png" alt="Logo" className="w-8 h-8 object-contain drop-shadow-[0_0_8px_rgba(59,130,246,0.5)]" />
            </div>
            <div>
              <h1 className="text-xl font-black bg-clip-text text-transparent bg-gradient-to-br from-[var(--text-main)] to-primary uppercase tracking-tighter leading-none">
                Smart<br/>Attendance
              </h1>
              <div className="flex items-center gap-1.5 mt-2">
                <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
                <p className="text-[9px] font-black tracking-[0.2em] uppercase opacity-40">Neural Active</p>
              </div>
            </div>
          </div>
          <div className="h-[1px] w-full bg-gradient-to-r from-border via-primary/20 to-transparent"></div>
        </div>

        <nav className="flex-1 px-4 py-2 space-y-1.5">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={() => setIsOpen?.(false)}
              className={({ isActive }) =>
                `flex items-center space-x-3 px-5 py-3.5 rounded-2xl transition-all duration-300 group ${
                  isActive
                    ? 'bg-primary/10 text-primary font-bold shadow-inner shadow-primary/5 border border-primary/20 translate-x-1'
                    : 'text-[var(--text-main)] opacity-60 hover:opacity-100 hover:bg-black/5 dark:hover:bg-white/5'
                }`
              }
            >
              <div className="transition-transform duration-300 group-hover:scale-110 group-active:scale-95">
                {item.icon}
              </div>
              <span className="text-sm tracking-tight">{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-6 border-t border-border mt-auto relative group flex flex-col gap-2">
          {/* Profile Hover Detail Card */}
          <div className="absolute bottom-full left-4 right-4 mb-4 p-5 glass-card rounded-[2rem] bg-panel/95 backdrop-blur-3xl border border-primary/20 shadow-2xl opacity-0 group-hover:opacity-100 translate-y-4 group-hover:translate-y-0 pointer-events-none transition-all duration-500 z-[110]">
            <div className="flex flex-col items-center text-center space-y-3">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-primary via-secondary to-accent p-1 shadow-lg shadow-primary/20">
                <div className="w-full h-full rounded-xl bg-panel flex items-center justify-center text-2xl font-black text-primary">
                  {(localStorage.getItem('auth_full_name') || localStorage.getItem('auth_user') || 'A')[0].toUpperCase()}
                </div>
              </div>
              <div>
                <p className="text-sm font-black uppercase tracking-tighter">
                   {localStorage.getItem('auth_full_name') || 'Administrator'}
                </p>
                <p className="text-[10px] opacity-40 font-bold uppercase tracking-widest mt-1">
                   {localStorage.getItem('auth_user') || 'admin'}@system.ai
                </p>
              </div>
              <div className="w-full h-[1px] bg-white/5"></div>
              <div className="grid grid-cols-2 gap-2 w-full">
                <div className="p-2 bg-white/5 rounded-xl border border-white/5">
                   <p className="text-[8px] opacity-30 font-black uppercase">Role</p>
                   <p className="text-[10px] font-bold">Super Admin</p>
                </div>
                <div className="p-2 bg-white/5 rounded-xl border border-white/5">
                   <p className="text-[8px] opacity-30 font-black uppercase">Status</p>
                   <p className="text-[10px] font-bold text-emerald-400">Verified</p>
                </div>
              </div>
            </div>
          </div>

          {/* Enhanced Profile Card */}
          <div className="flex items-center space-x-3 p-3 rounded-2xl bg-black/5 dark:bg-white/5 border border-border/50 transition-all duration-500 group-hover:border-primary/40 group-hover:bg-primary/5 cursor-help">
            <div className="relative">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-primary via-secondary to-accent flex items-center justify-center text-white font-black shadow-xl shadow-primary/10 transition-transform group-hover:scale-105">
                {(localStorage.getItem('auth_full_name') || localStorage.getItem('auth_user') || 'A')[0].toUpperCase()}
              </div>
              <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-lg bg-emerald-500 border-2 border-[var(--panel)] flex items-center justify-center">
                <div className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />
              </div>
            </div>
            
            <div className="flex-1 min-w-0">
              <p className="text-[11px] font-black truncate leading-tight mb-0.5">
                {localStorage.getItem('auth_full_name') || localStorage.getItem('auth_user') || 'Admin User'}
              </p>
              <p className="text-[9px] opacity-40 uppercase font-bold tracking-[0.1em] truncate">
                System Administrator
              </p>
            </div>

            <button 
              onClick={(e) => { e.stopPropagation(); onLogout(); }}
              className="p-2.5 text-red-500/70 hover:text-red-500 hover:bg-red-500/10 rounded-xl transition-all shadow-sm active:scale-90 relative z-20"
              title="Logout"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;

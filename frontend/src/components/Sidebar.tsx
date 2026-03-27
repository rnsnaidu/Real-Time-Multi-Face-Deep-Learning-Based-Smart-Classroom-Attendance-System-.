import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Video, Users, FileBarChart, Settings, LogOut } from 'lucide-react';

interface SidebarProps {
  onLogout: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ onLogout }) => {
  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: <LayoutDashboard size={20} /> },
    { path: '/live', label: 'Live Monitor', icon: <Video size={20} /> },
    { path: '/students', label: 'Students', icon: <Users size={20} /> },
    { path: '/reports', label: 'Reports', icon: <FileBarChart size={20} /> },
    { path: '/settings', label: 'Settings', icon: <Settings size={20} /> },
  ];

  return (
    <aside className="w-64 bg-panel border-r border-border h-full flex flex-col transition-colors duration-300">
      <div className="p-6">
        <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-accent uppercase tracking-tighter">
          Smart Attendance
        </h1>
        <div className="h-0.5 w-8 bg-primary/40 mt-1 rounded-full"></div>
      </div>
      <nav className="flex-1 px-4 space-y-2">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-300 ${
                isActive
                  ? 'bg-primary/10 text-primary font-bold shadow-sm shadow-primary/5 translate-x-1'
                  : 'text-[var(--text-main)] opacity-60 hover:opacity-100 hover:bg-[var(--border)]/30'
              }`
            }
          >
            {item.icon}
            <span className="text-sm">{item.label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="p-4 border-t border-border mt-auto">
        <div className="flex items-center justify-between p-2 rounded-2xl hover:bg-[var(--border)]/20 transition-all group">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-[14px] bg-gradient-to-tr from-primary to-accent flex items-center justify-center text-white font-black shadow-lg shadow-primary/10">
              A
            </div>
            <div className="overflow-hidden">
              <p className="text-xs font-black truncate">{localStorage.getItem('auth_user') || 'Admin User'}</p>
              <p className="text-[10px] opacity-40 uppercase font-bold tracking-widest">Faculty</p>
            </div>
          </div>
          <button 
            onClick={onLogout}
            className="p-2 hover:bg-red-500/10 hover:text-red-500 rounded-xl transition-all text-[var(--text-main)] opacity-20 group-hover:opacity-100"
            title="Logout"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;

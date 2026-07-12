import { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  Truck, 
  Users, 
  Milestone, 
  Wrench, 
  DollarSign, 
  BarChart3, 
  LogOut, 
  UserCircle 
} from 'lucide-react';

// Subcomponents
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import Vehicles from './components/Vehicles';
import Drivers from './components/Drivers';
import Trips from './components/Trips';
import Maintenance from './components/Maintenance';
import Expenses from './components/Expenses';
import Analytics from './components/Analytics';

export default function App() {
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState('dashboard');

  useEffect(() => {
    // Check if user session exists in local storage
    const storedUser = localStorage.getItem('user');
    const storedToken = localStorage.getItem('token');
    if (storedUser && storedToken) {
      setUser(JSON.parse(storedUser));
    }
  }, []);

  const handleLoginSuccess = (loggedInUser) => {
    setUser(loggedInUser);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  if (!user) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  // Navigation Items with Roles checking permissions (if any need to be hidden, or just checked)
  const navItems = [
    { id: 'dashboard', name: 'Dashboard', icon: <LayoutDashboard size={18} /> },
    { id: 'vehicles', name: 'Vehicles', icon: <Truck size={18} /> },
    { id: 'drivers', name: 'Drivers', icon: <Users size={18} /> },
    { id: 'trips', name: 'Trips', icon: <Milestone size={18} /> },
    { id: 'maintenance', name: 'Maintenance', icon: <Wrench size={18} /> },
    { id: 'expenses', name: 'Expenses', icon: <DollarSign size={18} /> },
    { id: 'analytics', name: 'Analytics', icon: <BarChart3 size={18} /> },
  ];

  return (
    <div className="flex h-screen bg-obsidian text-slate-100 font-sans overflow-hidden relative">
      {/* Premium Animated Ambient Background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-[20%] -right-[10%] w-[70%] h-[70%] rounded-full bg-cyan-900/20 blur-[120px] mix-blend-screen animate-pulse duration-1000"></div>
        <div className="absolute top-[40%] -left-[10%] w-[50%] h-[50%] rounded-full bg-indigo-900/20 blur-[100px] mix-blend-screen animate-pulse duration-700 delay-300"></div>
      </div>

      {/* Sidebar Navigation */}
      <aside className="w-72 glass-panel flex flex-col shrink-0 z-20 border-r border-glass-border">
        <div className="space-y-8 py-8 flex-1 overflow-y-auto">
          {/* Logo Branding */}
          <div className="px-8 flex items-center gap-4 shrink-0">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-cyan-400 to-blue-600 flex items-center justify-center font-bold text-white shadow-[0_0_20px_rgba(34,211,238,0.4)]">
              <Truck size={22} className="text-white" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-gradient">
                TransitOps
              </h1>
              <span className="text-[10px] text-cyan-400/70 font-semibold tracking-widest uppercase">Smart Platform</span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="px-4 space-y-2">
            {navItems.map((item, index) => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-4 px-5 py-3.5 rounded-xl text-sm font-semibold transition-all duration-300 group relative overflow-hidden ${
                  activeTab === item.id
                    ? 'bg-cyan-950/40 border border-cyan-500/30 text-cyan-50 shadow-[0_0_15px_rgba(6,182,212,0.15)]'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-glass/80 border border-transparent'
                }`}
                style={{ animationDelay: `${index * 50}ms` }}
              >
                {activeTab === item.id && (
                  <div className="absolute left-0 top-0 w-1 h-full bg-gradient-to-b from-cyan-400 to-blue-500 rounded-r-md"></div>
                )}
                <span className={activeTab === item.id ? 'text-cyan-400 drop-shadow-[0_0_8px_rgba(34,211,238,0.8)]' : 'text-slate-500 group-hover:text-cyan-400/70 transition-colors'}>
                  {item.icon}
                </span>
                <span className="tracking-wide">{item.name}</span>
              </button>
            ))}
          </nav>
        </div>

        {/* User Card & Logout Button */}
        <div className="p-5 border-t border-glass-border/60 space-y-4 bg-glass/30">
          <div className="flex items-center gap-3 bg-obsidian/60 rounded-xl p-3 border border-glass-border/80 shadow-inner">
            <div className="relative">
              <UserCircle size={36} className="text-cyan-500" />
              <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-obsidian"></div>
            </div>
            <div className="overflow-hidden flex-1">
              <span className="text-sm font-bold text-slate-100 block truncate">{user.full_name || 'System Admin'}</span>
              <span className="text-[10px] font-medium text-slate-400 block truncate">{user.email}</span>
            </div>
            <span className="text-[9px] font-bold text-cyan-400 bg-cyan-950/50 px-2 py-1 rounded-md uppercase tracking-widest border border-cyan-500/20">
              {user.role}
            </span>
          </div>

          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 bg-obsidian/40 hover:bg-red-500/15 border border-glass-border hover:border-red-500/30 text-slate-400 hover:text-red-400 py-3 rounded-xl text-xs font-semibold transition-all duration-300 group"
          >
            <LogOut size={16} className="group-hover:scale-110 transition-transform" />
            Secure Logout
          </button>
        </div>
      </aside>

      {/* Main Display Layout */}
      <main className="flex-1 flex flex-col overflow-hidden relative z-10">
        {/* Top bar details summary */}
        <header className="h-20 border-b border-glass-border bg-glass/40 backdrop-blur-md flex items-center justify-between px-10 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-8 h-8 rounded-full bg-cyan-500/10 border border-cyan-500/20">
              <div className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse"></div>
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Network Status</span>
              <span className="text-xs font-medium text-slate-300">Terminal Server <span className="text-cyan-400 font-mono ml-1">ONLINE</span></span>
            </div>
          </div>

          <div className="flex flex-col items-end">
             <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Local Node Time</span>
            <span className="text-sm font-mono text-slate-300 bg-obsidian/50 px-3 py-1 rounded-lg border border-glass-border mt-1">
              {new Date().toLocaleTimeString()}
            </span>
          </div>
        </header>

        {/* Panel Content Scroll Container */}
        <div className="flex-1 overflow-y-auto p-10 relative">
          <div className="max-w-7xl mx-auto">
            {activeTab === 'dashboard' && <Dashboard />}
            {activeTab === 'vehicles' && <Vehicles userRole={user.role} />}
            {activeTab === 'drivers' && <Drivers userRole={user.role} />}
            {activeTab === 'trips' && <Trips userRole={user.role} />}
            {activeTab === 'maintenance' && <Maintenance userRole={user.role} />}
            {activeTab === 'expenses' && <Expenses userRole={user.role} />}
            {activeTab === 'analytics' && <Analytics />}
          </div>
        </div>
      </main>
    </div>
  );
}

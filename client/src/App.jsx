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
    <div className="flex h-screen bg-slate-950 text-slate-100 font-sans overflow-hidden">
      {/* Background ambient gradient */}
      <div className="absolute top-0 right-0 w-[45%] h-[45%] bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.06),transparent_60%)] pointer-events-none" />

      {/* Sidebar Navigation */}
      <aside className="w-64 bg-slate-900/40 border-r border-slate-800/80 backdrop-blur-xl flex flex-col justify-between shrink-0 z-20">
        <div className="space-y-8 py-6">
          {/* Logo Branding */}
          <div className="px-6 flex items-center gap-3">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center font-bold text-white shadow-lg shadow-blue-500/20">
              T
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent">
                TransitOps
              </h1>
              <span className="text-[10px] text-slate-500 font-medium">Smart Platform</span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="px-3 space-y-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-xs font-semibold uppercase tracking-wider transition-all duration-200 group ${
                  activeTab === item.id
                    ? 'bg-gradient-to-r from-blue-600/15 to-indigo-600/10 border border-blue-500/25 text-blue-400 font-bold shadow-md shadow-blue-500/5'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/30 border border-transparent'
                }`}
              >
                <span className={activeTab === item.id ? 'text-blue-400' : 'text-slate-500 group-hover:text-slate-350 transition-colors'}>
                  {item.icon}
                </span>
                {item.name}
              </button>
            ))}
          </nav>
        </div>

        {/* User Card & Logout Button */}
        <div className="p-4 border-t border-slate-800/80 space-y-4">
          <div className="flex items-center gap-3 bg-slate-950/40 rounded-xl p-3 border border-slate-800/50">
            <UserCircle size={32} className="text-slate-450" />
            <div className="overflow-hidden">
              <span className="text-xs font-bold text-slate-200 block truncate">{user.full_name || 'User'}</span>
              <span className="text-[9px] font-medium text-slate-500 block truncate mt-0.5">{user.email}</span>
              <span className="text-[9px] font-bold text-blue-500 uppercase tracking-widest block mt-1">
                {user.role}
              </span>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 bg-slate-900/50 hover:bg-red-500/10 border border-slate-800 hover:border-red-500/20 text-slate-400 hover:text-red-400 py-2.5 rounded-lg text-xs font-semibold transition-all duration-200"
          >
            <LogOut size={14} />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Display Layout */}
      <main className="flex-1 flex flex-col overflow-hidden relative z-10">
        {/* Top bar details summary */}
        <header className="h-16 border-b border-slate-800/80 bg-slate-950/20 backdrop-blur-md flex items-center justify-between px-8">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span className="font-semibold text-slate-300">Terminal Server:</span>
            <span className="font-mono bg-slate-900 border border-slate-800 rounded px-1.5 py-0.5 text-blue-400">Online</span>
          </div>

          <div className="text-xs text-slate-400">
            <span>Local Node Time: {new Date().toLocaleTimeString()}</span>
          </div>
        </header>

        {/* Panel Content Scroll Container */}
        <div className="flex-1 overflow-y-auto px-8 py-8">
          {activeTab === 'dashboard' && <Dashboard />}
          {activeTab === 'vehicles' && <Vehicles userRole={user.role} />}
          {activeTab === 'drivers' && <Drivers userRole={user.role} />}
          {activeTab === 'trips' && <Trips userRole={user.role} />}
          {activeTab === 'maintenance' && <Maintenance userRole={user.role} />}
          {activeTab === 'expenses' && <Expenses userRole={user.role} />}
          {activeTab === 'analytics' && <Analytics />}
        </div>
      </main>
    </div>
  );
}

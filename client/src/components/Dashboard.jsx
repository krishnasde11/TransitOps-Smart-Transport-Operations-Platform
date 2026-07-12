import { useState, useEffect } from 'react';
import { 
  Truck, 
  UserCheck, 
  Wrench, 
  TrendingUp, 
  MapPin, 
  Filter, 
  AlertCircle 
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  PieChart, 
  Pie, 
  Cell 
} from 'recharts';

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters state
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [regionFilter, setRegionFilter] = useState('');

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const token = localStorage.getItem('token');
      
      const [statsRes, vehiclesRes] = await Promise.all([
        fetch('/api/reports/dashboard', {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        fetch('/api/vehicles', {
          headers: { 'Authorization': `Bearer ${token}` }
        })
      ]);

      if (!statsRes.ok || !vehiclesRes.ok) {
        throw new Error('Failed to load dashboard data');
      }

      const statsData = await statsRes.json();
      const vehiclesData = await vehiclesRes.json();

      setStats(statsData);
      setVehicles(vehiclesData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-xl flex items-center gap-3">
        <AlertCircle size={20} />
        <p>{error}</p>
      </div>
    );
  }

  // Filter logic for vehicles display/breakdown
  const filteredVehicles = vehicles.filter(v => {
    return (
      (typeFilter === '' || v.type === typeFilter) &&
      (statusFilter === '' || v.status === statusFilter) &&
      (regionFilter === '' || v.region === regionFilter)
    );
  });

  // Derived KPI Stats based on active filters
  const activeCount = filteredVehicles.filter(v => v.status === 'On Trip').length;
  const availableCount = filteredVehicles.filter(v => v.status === 'Available').length;
  const maintenanceCount = filteredVehicles.filter(v => v.status === 'In Shop').length;
  const totalCount = filteredVehicles.filter(v => v.status !== 'Retired').length;
  const utilizationRate = totalCount > 0 ? ((activeCount / totalCount) * 100).toFixed(1) : 0;

  // Chart Data preparation
  const regionStats = filteredVehicles.reduce((acc, v) => {
    acc[v.region] = (acc[v.region] || 0) + 1;
    return acc;
  }, {});

  const barChartData = Object.keys(regionStats).map(region => ({
    name: region,
    value: regionStats[region]
  }));

  const pieChartData = [
    { name: 'Available', value: availableCount, color: '#22d3ee' }, // cyan-400
    { name: 'On Trip', value: activeCount, color: '#6366f1' },      // indigo-500
    { name: 'In Shop', value: maintenanceCount, color: '#ec4899' }  // pink-500
  ].filter(item => item.value > 0);

  // Filter lists extracting
  const uniqueTypes = [...new Set(vehicles.map(v => v.type))];
  const uniqueRegions = [...new Set(vehicles.map(v => v.region))];

  return (
    <div className="space-y-10 pb-10">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 animate-fadeInUp stagger-1">
        <div>
          <h2 className="text-3xl font-extrabold text-white tracking-tight">Operations <span className="text-cyan-400">Control Center</span></h2>
          <p className="text-slate-400 text-sm mt-2 max-w-lg">Real-time status monitoring, alerts, and dynamic vehicle utilization indicators across all active regions.</p>
        </div>

        {/* Global Filters */}
        <div className="flex flex-wrap items-center gap-3 glass-card rounded-2xl p-3">
          <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-cyan-500/10 mr-1">
            <Filter size={16} className="text-cyan-400" />
          </div>
          
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="bg-obsidian/80 border border-glass-border/50 rounded-xl px-4 py-2 text-xs font-semibold text-slate-200 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/50 transition-all cursor-pointer hover:bg-glass"
          >
            <option value="">All Types</option>
            {uniqueTypes.map(t => <option key={t} value={t}>{t}</option>)}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-obsidian/80 border border-glass-border/50 rounded-xl px-4 py-2 text-xs font-semibold text-slate-200 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/50 transition-all cursor-pointer hover:bg-glass"
          >
            <option value="">All Statuses</option>
            <option value="Available">Available</option>
            <option value="On Trip">On Trip</option>
            <option value="In Shop">In Shop</option>
          </select>

          <select
            value={regionFilter}
            onChange={(e) => setRegionFilter(e.target.value)}
            className="bg-obsidian/80 border border-glass-border/50 rounded-xl px-4 py-2 text-xs font-semibold text-slate-200 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/50 transition-all cursor-pointer hover:bg-glass"
          >
            <option value="">All Regions</option>
            {uniqueRegions.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
        {/* KPI: Fleet Utilization */}
        <div className="glass-card rounded-2xl p-6 flex flex-col justify-between animate-fadeInUp stagger-2 group cursor-default hover:-translate-y-1 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-cyan-500/10 rounded-bl-full -z-10 group-hover:scale-110 transition-transform"></div>
          <div className="flex justify-between items-start mb-4">
            <div className="bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 p-3 rounded-xl group-hover:bg-cyan-500/20 transition-colors">
              <TrendingUp size={22} className="group-hover:animate-bounce" />
            </div>
            <span className="text-[10px] font-bold text-cyan-400 uppercase tracking-widest bg-cyan-500/10 px-2 py-1 rounded-md">KPI</span>
          </div>
          <div>
            <h3 className="text-3xl font-extrabold text-white mb-1 group-hover:text-cyan-300 transition-colors">{utilizationRate}%</h3>
            <p className="text-slate-400 text-xs font-medium uppercase tracking-widest">Fleet Utilization</p>
          </div>
        </div>

        {/* KPI: Active Vehicles */}
        <div className="glass-card rounded-2xl p-6 flex flex-col justify-between animate-fadeInUp stagger-3 group cursor-default hover:-translate-y-1 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/10 rounded-bl-full -z-10 group-hover:scale-110 transition-transform"></div>
          <div className="flex justify-between items-start mb-4">
            <div className="bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 p-3 rounded-xl group-hover:bg-indigo-500/20 transition-colors">
              <Truck size={22} className="group-hover:-rotate-6 transition-transform" />
            </div>
          </div>
          <div>
            <h3 className="text-3xl font-extrabold text-white mb-1 group-hover:text-indigo-300 transition-colors">{activeCount}</h3>
            <p className="text-slate-400 text-xs font-medium uppercase tracking-widest">Active Vehicles</p>
          </div>
        </div>

        {/* KPI: In Shop */}
        <div className="glass-card rounded-2xl p-6 flex flex-col justify-between animate-fadeInUp stagger-4 group cursor-default hover:-translate-y-1 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-pink-500/10 rounded-bl-full -z-10 group-hover:scale-110 transition-transform"></div>
          <div className="flex justify-between items-start mb-4">
            <div className="bg-pink-500/10 border border-pink-500/20 text-pink-400 p-3 rounded-xl group-hover:bg-pink-500/20 transition-colors">
              <Wrench size={22} className="group-hover:rotate-12 transition-transform" />
            </div>
          </div>
          <div>
            <h3 className="text-3xl font-extrabold text-white mb-1 group-hover:text-pink-300 transition-colors">{maintenanceCount}</h3>
            <p className="text-slate-400 text-xs font-medium uppercase tracking-widest">In Maintenance</p>
          </div>
        </div>

        {/* KPI: Drivers On Duty */}
        <div className="glass-card rounded-2xl p-6 flex flex-col justify-between animate-fadeInUp stagger-5 group cursor-default hover:-translate-y-1 relative overflow-hidden">
           <div className="absolute top-0 right-0 w-24 h-24 bg-fuchsia-500/10 rounded-bl-full -z-10 group-hover:scale-110 transition-transform"></div>
          <div className="flex justify-between items-start mb-4">
            <div className="bg-fuchsia-500/10 border border-fuchsia-500/20 text-fuchsia-400 p-3 rounded-xl group-hover:bg-fuchsia-500/20 transition-colors">
              <UserCheck size={22} className="group-hover:scale-110 transition-transform" />
            </div>
          </div>
          <div>
            <h3 className="text-3xl font-extrabold text-white mb-1 group-hover:text-fuchsia-300 transition-colors">
              {typeFilter || regionFilter || statusFilter ? 'N/A' : (stats?.driversOnDuty || 0)}
            </h3>
            <p className="text-slate-400 text-xs font-medium uppercase tracking-widest">Drivers on Duty</p>
          </div>
        </div>
      </div>

      {/* Visual Analytics Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-fadeInUp" style={{ animationDelay: '600ms' }}>
        {/* Vehicles by Region Bar Chart */}
        <div className="glass-card rounded-2xl p-7">
          <div className="flex items-center gap-3 mb-8">
            <div className="p-2 bg-blue-500/10 rounded-lg">
              <MapPin size={18} className="text-blue-400" />
            </div>
            <h4 className="text-sm font-bold uppercase tracking-widest text-slate-200">
              Vehicles by Region
            </h4>
          </div>
          
          <div className="h-72">
            {barChartData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-slate-500 text-sm font-medium">No vehicles match filters</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <XAxis dataKey="name" stroke="#475569" fontSize={11} tickLine={false} axisLine={false} dy={10} />
                  <YAxis stroke="#475569" fontSize={11} tickLine={false} axisLine={false} dx={-10} />
                  <Tooltip 
                    cursor={{ fill: 'rgba(34, 211, 238, 0.05)' }}
                    contentStyle={{ backgroundColor: '#0F131D', border: '1px solid #1E293B', borderRadius: '12px', boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.5)' }}
                    itemStyle={{ color: '#22d3ee', fontWeight: 'bold' }}
                    labelStyle={{ color: '#94a3b8', fontSize: '12px', marginBottom: '4px' }}
                  />
                  <Bar dataKey="value" fill="url(#colorCyanIndigo)" radius={[6, 6, 0, 0]} />
                  <defs>
                    <linearGradient id="colorCyanIndigo" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0.8}/>
                    </linearGradient>
                  </defs>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Fleet Allocation Status Pie Chart */}
        <div className="glass-card rounded-2xl p-7">
          <div className="flex items-center gap-3 mb-8">
            <div className="p-2 bg-emerald-500/10 rounded-lg">
              <Truck size={18} className="text-emerald-400" />
            </div>
            <h4 className="text-sm font-bold uppercase tracking-widest text-slate-200">
              Allocation Status
            </h4>
          </div>
          
          <div className="h-72 flex flex-col md:flex-row items-center justify-center gap-10">
            {pieChartData.length === 0 ? (
              <div className="text-slate-500 text-sm font-medium">No vehicles match filters</div>
            ) : (
              <>
                <div className="w-56 h-56 relative">
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <span className="text-3xl font-bold text-white drop-shadow-md">{totalCount}</span>
                  </div>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieChartData}
                        cx="50%"
                        cy="50%"
                        innerRadius={70}
                        outerRadius={95}
                        paddingAngle={6}
                        stroke="none"
                        dataKey="value"
                      >
                        {pieChartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} style={{ filter: `drop-shadow(0px 0px 4px ${entry.color}80)` }} />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#0F131D', border: '1px solid #1E293B', borderRadius: '12px', boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.5)' }}
                        itemStyle={{ fontWeight: 'bold' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="flex flex-col gap-4">
                  {pieChartData.map((item, index) => (
                    <div key={index} className="flex items-center gap-4 bg-obsidian/40 border border-glass-border/50 rounded-xl p-3 pr-6 hover:bg-glass/80 transition-colors cursor-default">
                      <div className="w-4 h-4 rounded-full border-2 border-obsidian shadow-sm" style={{ backgroundColor: item.color, boxShadow: `0 0 10px ${item.color}80` }} />
                      <div className="flex flex-col">
                        <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{item.name}</span>
                        <span className="text-lg text-slate-100 font-extrabold">{item.value}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

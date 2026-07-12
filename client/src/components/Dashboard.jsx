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
    { name: 'Available', value: availableCount, color: '#10B981' },
    { name: 'On Trip', value: activeCount, color: '#3B82F6' },
    { name: 'In Shop', value: maintenanceCount, color: '#F59E0B' }
  ].filter(item => item.value > 0);

  // Filter lists extracting
  const uniqueTypes = [...new Set(vehicles.map(v => v.type))];
  const uniqueRegions = [...new Set(vehicles.map(v => v.region))];

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-100">Operations Control Center</h2>
          <p className="text-slate-400 text-sm mt-1">Real-time status monitoring, alerts, and vehicle utilization indicators.</p>
        </div>

        {/* Global Filters */}
        <div className="flex flex-wrap items-center gap-3 bg-slate-900/40 border border-slate-800/80 rounded-xl p-3 backdrop-blur-md">
          <Filter size={16} className="text-slate-400" />
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider mr-2">Filter Board:</span>
          
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
          >
            <option value="">All Types</option>
            {uniqueTypes.map(t => <option key={t} value={t}>{t}</option>)}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
          >
            <option value="">All Statuses</option>
            <option value="Available">Available</option>
            <option value="On Trip">On Trip</option>
            <option value="In Shop">In Shop</option>
          </select>

          <select
            value={regionFilter}
            onChange={(e) => setRegionFilter(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
          >
            <option value="">All Regions</option>
            {uniqueRegions.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI: Fleet Utilization */}
        <div className="bg-slate-900/40 border border-slate-800/80 rounded-xl p-5 backdrop-blur-md flex items-center justify-between shadow-lg">
          <div>
            <p className="text-slate-400 text-xs font-medium uppercase tracking-wider">Fleet Utilization</p>
            <h3 className="text-2xl font-bold text-slate-100 mt-2">{utilizationRate}%</h3>
          </div>
          <div className="bg-blue-500/10 border border-blue-500/20 text-blue-400 p-3 rounded-lg">
            <TrendingUp size={20} />
          </div>
        </div>

        {/* KPI: Active Vehicles */}
        <div className="bg-slate-900/40 border border-slate-800/80 rounded-xl p-5 backdrop-blur-md flex items-center justify-between shadow-lg">
          <div>
            <p className="text-slate-400 text-xs font-medium uppercase tracking-wider">Active Vehicles</p>
            <h3 className="text-2xl font-bold text-slate-100 mt-2">{activeCount}</h3>
          </div>
          <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-3 rounded-lg">
            <Truck size={20} />
          </div>
        </div>

        {/* KPI: In Shop */}
        <div className="bg-slate-900/40 border border-slate-800/80 rounded-xl p-5 backdrop-blur-md flex items-center justify-between shadow-lg">
          <div>
            <p className="text-slate-400 text-xs font-medium uppercase tracking-wider">In Maintenance</p>
            <h3 className="text-2xl font-bold text-slate-100 mt-2">{maintenanceCount}</h3>
          </div>
          <div className="bg-amber-500/10 border border-amber-500/20 text-amber-400 p-3 rounded-lg">
            <Wrench size={20} />
          </div>
        </div>

        {/* KPI: Drivers On Duty */}
        <div className="bg-slate-900/40 border border-slate-800/80 rounded-xl p-5 backdrop-blur-md flex items-center justify-between shadow-lg">
          <div>
            <p className="text-slate-400 text-xs font-medium uppercase tracking-wider">Drivers on Duty</p>
            <h3 className="text-2xl font-bold text-slate-100 mt-2">
              {typeFilter || regionFilter || statusFilter ? 'N/A' : (stats?.driversOnDuty || 0)}
            </h3>
          </div>
          <div className="bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 p-3 rounded-lg">
            <UserCheck size={20} />
          </div>
        </div>
      </div>

      {/* Visual Analytics Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Vehicles by Region Bar Chart */}
        <div className="bg-slate-900/40 border border-slate-800/80 rounded-xl p-6 backdrop-blur-md shadow-lg">
          <h4 className="text-sm font-bold uppercase tracking-wider text-slate-300 mb-6 flex items-center gap-2">
            <MapPin size={16} className="text-blue-400" />
            Vehicles by Region
          </h4>
          
          <div className="h-64">
            {barChartData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-slate-500 text-sm">No vehicles match filters</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barChartData}>
                  <XAxis dataKey="name" stroke="#64748B" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#64748B" fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '8px' }}
                    labelStyle={{ color: '#94a3b8', fontSize: '12px' }}
                  />
                  <Bar dataKey="value" fill="#2563eb" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Fleet Allocation Status Pie Chart */}
        <div className="bg-slate-900/40 border border-slate-800/80 rounded-xl p-6 backdrop-blur-md shadow-lg">
          <h4 className="text-sm font-bold uppercase tracking-wider text-slate-300 mb-6 flex items-center gap-2">
            <Truck size={16} className="text-emerald-400" />
            Allocation Status
          </h4>
          
          <div className="h-64 flex flex-col md:flex-row items-center justify-center gap-8">
            {pieChartData.length === 0 ? (
              <div className="text-slate-500 text-sm">No vehicles match filters</div>
            ) : (
              <>
                <div className="w-48 h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieChartData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {pieChartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '8px' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="flex flex-col gap-3">
                  {pieChartData.map((item, index) => (
                    <div key={index} className="flex items-center gap-2.5">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                      <span className="text-sm text-slate-300 font-medium">{item.name}:</span>
                      <span className="text-sm text-slate-400 font-bold">{item.value}</span>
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

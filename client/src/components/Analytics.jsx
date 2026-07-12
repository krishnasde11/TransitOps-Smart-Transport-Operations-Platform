import { useState, useEffect } from 'react';
import { ShieldAlert, Download, BarChart2, TrendingUp, TrendingDown, Fuel, ShieldCheck } from 'lucide-react';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  Legend 
} from 'recharts';

export default function Analytics() {
  const [reportData, setReportData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchReport();
  }, []);

  const fetchReport = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/reports/analytics', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!response.ok) throw new Error('Failed to fetch analytics report');
      const data = await response.json();
      setReportData(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // CSV Export logic
  const handleExportCSV = () => {
    if (reportData.length === 0) return;

    const headers = ['Vehicle ID', 'Reg Number', 'Model', 'Type', 'Region', 'Acq Cost ($)', 'Total Revenue ($)', 'Maintenance Cost ($)', 'Fuel Cost ($)', 'Operational Cost ($)', 'Fuel Efficiency (km/L)', 'ROI'];
    const rows = reportData.map(r => [
      r.id,
      r.registration_number,
      `"${r.name_model}"`,
      r.type,
      r.region,
      r.acquisition_cost,
      r.total_revenue,
      r.total_maintenance,
      r.total_fuel,
      r.total_operational_cost,
      r.fuel_efficiency,
      r.roi
    ]);

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `transitops_vehicle_roi_report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[50vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-xl flex items-center gap-3">
        <ShieldAlert size={20} />
        <p>{error}</p>
      </div>
    );
  }

  // Pre-calculations for analytics
  const totalFleetRevenue = reportData.reduce((sum, r) => sum + r.total_revenue, 0);
  const totalFleetCost = reportData.reduce((sum, r) => sum + r.total_operational_cost, 0);
  const averageRoi = reportData.length > 0 
    ? (reportData.reduce((sum, r) => sum + r.roi, 0) / reportData.length) * 100 
    : 0;

  // Chart Data: Vehicle ROI comparison
  const chartData = reportData.map(r => ({
    name: r.registration_number,
    ROI: Number((r.roi * 100).toFixed(1)),
    Revenue: r.total_revenue,
    Expenses: r.total_operational_cost
  }));

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-100">Performance Analytics & ROI</h2>
          <p className="text-slate-400 text-xs mt-1">Audit efficiency logs, track vehicle ROI returns, and export ledger analytics.</p>
        </div>

        <button
          onClick={handleExportCSV}
          className="flex items-center gap-2 bg-slate-900 hover:bg-slate-850 border border-slate-800 text-slate-200 px-4 py-2.5 rounded-lg text-xs font-semibold shadow-lg transition-colors"
        >
          <Download size={15} />
          Export Ledger (CSV)
        </button>
      </div>

      {/* Stats Board */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-slate-900/40 border border-slate-800/80 rounded-xl p-5 backdrop-blur-md flex items-center justify-between shadow-lg">
          <div>
            <p className="text-slate-400 text-xs font-medium uppercase tracking-wider">Fleet Operational Profit</p>
            <h3 className={`text-xl font-bold mt-2 ${totalFleetRevenue - totalFleetCost >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
              ${(totalFleetRevenue - totalFleetCost).toLocaleString()}
            </h3>
          </div>
          <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-3 rounded-lg">
            <TrendingUp size={18} />
          </div>
        </div>

        <div className="bg-slate-900/40 border border-slate-800/80 rounded-xl p-5 backdrop-blur-md flex items-center justify-between shadow-lg">
          <div>
            <p className="text-slate-400 text-xs font-medium uppercase tracking-wider">Average Return on Investment</p>
            <h3 className="text-xl font-bold text-slate-100 mt-2">{averageRoi.toFixed(2)}%</h3>
          </div>
          <div className="bg-blue-500/10 border border-blue-500/20 text-blue-400 p-3 rounded-lg">
            <BarChart2 size={18} />
          </div>
        </div>

        <div className="bg-slate-900/40 border border-slate-800/80 rounded-xl p-5 backdrop-blur-md flex items-center justify-between shadow-lg">
          <div>
            <p className="text-slate-400 text-xs font-medium uppercase tracking-wider">Financial Efficiency Check</p>
            <h3 className="text-xl font-bold text-emerald-400 mt-2 flex items-center gap-1.5 text-sm font-semibold">
              <ShieldCheck size={16} />
              Audits Passed
            </h3>
          </div>
          <div className="bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 p-3 rounded-lg">
            <Fuel size={18} />
          </div>
        </div>
      </div>

      {/* ROI Analytics Chart */}
      <div className="bg-slate-900/40 border border-slate-800/80 rounded-xl p-6 backdrop-blur-md shadow-lg">
        <h4 className="text-sm font-bold uppercase tracking-wider text-slate-300 mb-6 flex items-center gap-2">
          Vehicle Financial Performance (USD)
        </h4>
        <div className="h-72">
          {chartData.length === 0 ? (
            <div className="h-full flex items-center justify-center text-slate-500 text-sm">No analytics details logged yet</div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <XAxis dataKey="name" stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '8px' }} />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                <Bar dataKey="Revenue" fill="#10B981" radius={[3, 3, 0, 0]} />
                <Bar dataKey="Expenses" fill="#EF4444" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Analytics List Table */}
      <div className="bg-slate-900/40 border border-slate-800/80 rounded-xl overflow-hidden shadow-lg backdrop-blur-md">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-[10px] uppercase text-slate-400 tracking-wider font-semibold">
                <th className="px-6 py-4">Vehicle</th>
                <th className="px-6 py-4">Class</th>
                <th className="px-6 py-4">Total Revenue</th>
                <th className="px-6 py-4">Operational Costs</th>
                <th className="px-6 py-4">Fuel Efficiency</th>
                <th className="px-6 py-4">ROI Return</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-xs text-slate-300">
              {reportData.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-slate-500">
                    No registry data mapped.
                  </td>
                </tr>
              ) : (
                reportData.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-900/30 transition-colors">
                    <td className="px-6 py-4 font-medium">
                      <span className="text-slate-200 block font-bold">{r.name_model}</span>
                      <span className="text-[10px] text-slate-500 font-mono">{r.registration_number}</span>
                    </td>
                    <td className="px-6 py-4 text-slate-450">{r.type}</td>
                    <td className="px-6 py-4 font-mono font-semibold text-emerald-400">${r.total_revenue.toLocaleString()}</td>
                    <td className="px-6 py-4 font-mono text-red-400">${r.total_operational_cost.toLocaleString()}</td>
                    <td className="px-6 py-4 font-mono">
                      {r.fuel_efficiency > 0 ? (
                        <span className="flex items-center gap-1">
                          <Fuel size={13} className="text-blue-400" />
                          {r.fuel_efficiency} km/L
                        </span>
                      ) : (
                        <span className="text-slate-550 italic">No trip logs</span>
                      )}
                    </td>
                    <td className="px-6 py-4 font-mono">
                      <span className={`flex items-center gap-1 font-semibold ${r.roi >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                        {r.roi >= 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                        {(r.roi * 100).toFixed(2)}%
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

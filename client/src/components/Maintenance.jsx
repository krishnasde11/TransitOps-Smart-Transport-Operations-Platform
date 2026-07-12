import { useState, useEffect } from 'react';
import { ShieldAlert, Plus, CheckCircle, Wrench, X } from 'lucide-react';

export default function Maintenance({ userRole }) {
  const [logs, setLogs] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Form states
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedVehicleId, setSelectedVehicleId] = useState('');
  const [description, setDescription] = useState('');
  const [cost, setCost] = useState('');
  const [startDate, setStartDate] = useState('');

  const isManager = userRole === 'Fleet Manager';

  useEffect(() => {
    fetchLogs();
  }, []);

  const fetchLogs = async () => {
    try {
      const token = localStorage.getItem('token');
      const [logsRes, vehiclesRes] = await Promise.all([
        fetch('/api/maintenance', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/vehicles', { headers: { 'Authorization': `Bearer ${token}` } })
      ]);

      if (!logsRes.ok || !vehiclesRes.ok) {
        throw new Error('Failed to load maintenance configuration details');
      }

      const logsData = await logsRes.json();
      const vehiclesData = await vehiclesRes.json();

      setLogs(logsData);
      setVehicles(vehiclesData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenAdd = () => {
    if (!isManager) return;
    setSelectedVehicleId('');
    setDescription('');
    setCost('');
    setStartDate(new Date().toISOString().split('T')[0]);
    setError('');
    setShowAddModal(true);
  };

  const handleCreateRecord = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (Number(cost) < 0) {
      setError('Cost cannot be negative');
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/maintenance', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          vehicle_id: Number(selectedVehicleId),
          description,
          cost: Number(cost),
          start_date: startDate
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to open maintenance record');
      }

      setSuccess('Vehicle successfully sent to maintenance (Status set to In Shop)');
      setShowAddModal(false);
      fetchLogs();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCloseRecord = async (id) => {
    if (!isManager) return;
    if (!window.confirm('Close this maintenance log? Vehicle status will return to Available.')) return;

    setError('');
    setSuccess('');

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/maintenance/${id}/close`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to close maintenance log');
      }

      setSuccess('Maintenance log closed. Vehicle is now Available.');
      fetchLogs();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message);
      setTimeout(() => setError(''), 4000);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[50vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  // Filter vehicles that can be sent to maintenance (Available status, not retired)
  const maintainableVehicles = vehicles.filter(v => v.status === 'Available');

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-100">Maintenance & Shop Logs</h2>
          <p className="text-slate-400 text-xs mt-1">Track asset diagnostic logs, repair workflows, associated costs, and shop status.</p>
        </div>

        {isManager && (
          <button
            onClick={handleOpenAdd}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white px-4 py-2.5 rounded-lg text-xs font-semibold shadow-lg hover:shadow-blue-500/10 active:scale-95 transition-all"
          >
            <Plus size={16} />
            Log Maintenance
          </button>
        )}
      </div>

      {/* Notices */}
      {success && (
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs rounded-lg">
          {success}
        </div>
      )}
      {error && !showAddModal && (
        <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-xs rounded-lg flex items-center gap-2">
          <ShieldAlert size={16} />
          {error}
        </div>
      )}

      {/* Log list table */}
      <div className="bg-slate-900/40 border border-slate-800/80 rounded-xl overflow-hidden shadow-lg backdrop-blur-md">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-[10px] uppercase text-slate-400 tracking-wider font-semibold">
                <th className="px-6 py-4">Vehicle</th>
                <th className="px-6 py-4">Description</th>
                <th className="px-6 py-4">Cost</th>
                <th className="px-6 py-4">Start Date</th>
                <th className="px-6 py-4">End Date</th>
                <th className="px-6 py-4">Status</th>
                {isManager && <th className="px-6 py-4 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-xs text-slate-300">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={isManager ? 7 : 6} className="px-6 py-8 text-center text-slate-500">
                    No maintenance records logged in the system.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-900/30 transition-colors">
                    <td className="px-6 py-4 font-medium">
                      <span className="text-slate-200 block">{log.name_model}</span>
                      <span className="text-[10px] text-slate-500 font-mono">{log.registration_number}</span>
                    </td>
                    <td className="px-6 py-4 max-w-xs truncate">{log.description}</td>
                    <td className="px-6 py-4 font-mono font-semibold text-slate-200">${log.cost}</td>
                    <td className="px-6 py-4">{log.start_date ? log.start_date.split('T')[0] : 'N/A'}</td>
                    <td className="px-6 py-4">
                      {log.end_date ? log.end_date.split('T')[0] : <span className="text-slate-500 italic">Ongoing</span>}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase ${
                        log.status === 'Active' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                        'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                      }`}>
                        {log.status}
                      </span>
                    </td>
                    {isManager && (
                      <td className="px-6 py-4 text-right">
                        {log.status === 'Active' && (
                          <button
                            onClick={() => handleCloseRecord(log.id)}
                            className="flex items-center gap-1 text-[10px] bg-emerald-500/10 hover:bg-emerald-600 text-emerald-400 hover:text-white border border-emerald-500/20 px-2.5 py-1 rounded-md font-semibold transition-all ml-auto"
                          >
                            <CheckCircle size={12} />
                            Close Log
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Plan Maintenance Dialog */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-xl shadow-2xl overflow-hidden animate-zoomIn">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
              <h3 className="text-base font-bold text-slate-100">Send Vehicle to Shop</h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-200">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateRecord} className="p-6 space-y-4">
              {error && (
                <div className="p-2.5 bg-red-500/10 border border-red-500/20 text-red-400 text-xs rounded-lg">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">Select Vehicle</label>
                <select
                  value={selectedVehicleId}
                  onChange={(e) => setSelectedVehicleId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none"
                  required
                >
                  <option value="">-- Choose Vehicle --</option>
                  {maintainableVehicles.map(v => (
                    <option key={v.id} value={v.id}>{v.name_model} ({v.registration_number})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">Diagnostic / Work Description</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none h-20"
                  placeholder="e.g. Engine Oil Change & Brake pad check"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">Estimated Cost (USD)</label>
                  <input
                    type="number"
                    value={cost}
                    onChange={(e) => setCost(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none"
                    placeholder="200"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">Shop Entry Date</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 mt-6 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="bg-slate-850 hover:bg-slate-800 border border-slate-800 text-slate-300 px-4 py-2 rounded-lg text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg text-xs font-semibold shadow-lg"
                >
                  Confirm Shop Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

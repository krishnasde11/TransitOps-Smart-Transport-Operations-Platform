import { useState, useEffect } from 'react';
import { Play, CheckCircle, XCircle, FileText, ChevronRight, ShieldAlert } from 'lucide-react';

export default function Trips({ userRole }) {
  const [trips, setTrips] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Trip Creation Form
  const [showAddModal, setShowAddModal] = useState(false);
  const [source, setSource] = useState('');
  const [destination, setDestination] = useState('');
  const [selectedVehicleId, setSelectedVehicleId] = useState('');
  const [selectedDriverId, setSelectedDriverId] = useState('');
  const [cargoWeight, setCargoWeight] = useState('');
  const [plannedDistance, setPlannedDistance] = useState('');
  const [revenue, setRevenue] = useState('');

  // Trip Completion Form
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [completingTripId, setCompletingTripId] = useState(null);
  const [finalOdometer, setFinalOdometer] = useState('');
  const [fuelConsumed, setFuelConsumed] = useState('');

  const canAction = userRole === 'Fleet Manager' || userRole === 'Driver';

  useEffect(() => {
    fetchTripsData();
  }, []);

  const fetchTripsData = async () => {
    try {
      const token = localStorage.getItem('token');
      const [tripsRes, vehiclesRes, driversRes] = await Promise.all([
        fetch('/api/trips', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/vehicles', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/drivers', { headers: { 'Authorization': `Bearer ${token}` } })
      ]);

      if (!tripsRes.ok || !vehiclesRes.ok || !driversRes.ok) {
        throw new Error('Failed to load operations data');
      }

      const tripsData = await tripsRes.json();
      const vehiclesData = await vehiclesRes.json();
      const driversData = await driversRes.json();

      setTrips(tripsData);
      // Filter list of selectable options
      setVehicles(vehiclesData);
      setDrivers(driversData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenAdd = () => {
    setSource('');
    setDestination('');
    setSelectedVehicleId('');
    setSelectedDriverId('');
    setCargoWeight('');
    setPlannedDistance('');
    setRevenue('');
    setError('');
    setShowAddModal(true);
  };

  const handleCreateTrip = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    // Pre-validations
    const v = vehicles.find(item => item.id === Number(selectedVehicleId));
    if (v && Number(cargoWeight) > Number(v.max_load_capacity)) {
      setError(`Cargo weight exceeds vehicle max load capacity (${v.max_load_capacity} kg)`);
      return;
    }

    const payload = {
      source,
      destination,
      vehicle_id: Number(selectedVehicleId),
      driver_id: Number(selectedDriverId),
      cargo_weight: Number(cargoWeight),
      planned_distance: Number(plannedDistance),
      revenue: Number(revenue) || 0
    };

    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/trips', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to plan trip');
      }

      setSuccess('Trip created successfully as Draft!');
      setShowAddModal(false);
      fetchTripsData();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDispatch = async (id) => {
    if (!window.confirm('Dispatch this trip? Both driver and vehicle statuses will shift to On Trip.')) return;
    setError('');
    setSuccess('');

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/trips/${id}/dispatch`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to dispatch trip');
      }

      setSuccess('Trip dispatched successfully!');
      fetchTripsData();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message);
      setTimeout(() => setError(''), 4000);
    }
  };

  const handleOpenComplete = (id) => {
    setCompletingTripId(id);
    setFinalOdometer('');
    setFuelConsumed('');
    setError('');
    setShowCompleteModal(true);
  };

  const handleCompleteTrip = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/trips/${completingTripId}/complete`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          final_odometer: Number(finalOdometer),
          fuel_consumed: Number(fuelConsumed)
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to log trip completion');
      }

      setSuccess('Trip logged as Completed!');
      setShowCompleteModal(false);
      fetchTripsData();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCancel = async (id) => {
    if (!window.confirm('Are you sure you want to cancel this trip assignment?')) return;
    setError('');
    setSuccess('');

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/trips/${id}/cancel`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to cancel trip');
      }

      setSuccess('Trip cancelled successfully.');
      fetchTripsData();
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

  // Filter available drivers & vehicles for dropdown selection
  const availableVehicles = vehicles.filter(v => v.status === 'Available');
  const availableDrivers = drivers.filter(d => {
    const today = new Date().toISOString().split('T')[0];
    const expiry = d.license_expiry_date ? d.license_expiry_date.split('T')[0] : '';
    return d.status === 'Available' && expiry >= today;
  });

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-100">Trip Management</h2>
          <p className="text-slate-400 text-xs mt-1">Plan schedules, dispatch vehicles, log distances, and track delivery lifecycles.</p>
        </div>

        {canAction && (
          <button
            onClick={handleOpenAdd}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white px-4 py-2.5 rounded-lg text-xs font-semibold shadow-lg hover:shadow-blue-500/10 active:scale-95 transition-all"
          >
            Plan Trip
          </button>
        )}
      </div>

      {/* Notices */}
      {success && (
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs rounded-lg">
          {success}
        </div>
      )}
      {error && !showAddModal && !showCompleteModal && (
        <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-xs rounded-lg flex items-center gap-2 animate-shake">
          <ShieldAlert size={16} />
          {error}
        </div>
      )}

      {/* Grid Trips Log */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {trips.map((t) => (
          <div key={t.id} className="bg-slate-900/40 border border-slate-800/80 rounded-xl p-5 backdrop-blur-md flex flex-col justify-between shadow-lg relative overflow-hidden">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider ${
                  t.status === 'Draft' ? 'bg-slate-500/15 text-slate-400 border border-slate-500/20' :
                  t.status === 'Dispatched' ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' :
                  t.status === 'Completed' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                  'bg-red-500/10 text-red-400 border border-red-500/20'
                }`}>
                  {t.status}
                </span>
                <span className="text-xs text-slate-500 font-medium">Revenue: ${t.revenue}</span>
              </div>

              {/* Route */}
              <div className="flex items-center gap-4 bg-slate-950/50 rounded-xl p-3.5 border border-slate-800/40">
                <div className="text-xs">
                  <span className="text-slate-500 block uppercase tracking-wider text-[9px] font-semibold">Origin</span>
                  <span className="text-slate-200 font-bold">{t.source}</span>
                </div>
                <ChevronRight size={16} className="text-slate-600 shrink-0" />
                <div className="text-xs">
                  <span className="text-slate-500 block uppercase tracking-wider text-[9px] font-semibold">Destination</span>
                  <span className="text-slate-200 font-bold">{t.destination}</span>
                </div>
              </div>

              {/* Assigned assets */}
              <div className="grid grid-cols-2 gap-4 text-xs bg-slate-900/20 rounded-lg p-3">
                <div>
                  <span className="text-slate-500 block text-[10px]">Vehicle Assigned</span>
                  <span className="text-slate-300 font-medium">{t.vehicle_name}</span>
                  <span className="text-[10px] text-slate-500 font-mono block">({t.vehicle_reg})</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px]">Driver Assigned</span>
                  <span className="text-slate-300 font-medium">{t.driver_name}</span>
                  <span className="text-[10px] text-slate-500 block">Score: {t.safety_score || 100}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs pt-2">
                <div>
                  <span className="text-slate-500 block">Cargo Weight</span>
                  <span className="text-slate-300 font-medium">{t.cargo_weight} kg</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Distance</span>
                  <span className="text-slate-300 font-medium">{t.planned_distance} km</span>
                </div>
                {t.status === 'Completed' && (
                  <>
                    <div>
                      <span className="text-slate-500 block">Final Odo</span>
                      <span className="text-slate-300 font-medium">{t.final_odometer} km</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Fuel Used</span>
                      <span className="text-slate-300 font-medium">{t.fuel_consumed} L</span>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Workflow state buttons */}
            {canAction && t.status !== 'Completed' && t.status !== 'Cancelled' && (
              <div className="flex items-center justify-end gap-3 mt-6 pt-4 border-t border-slate-800/60">
                {t.status === 'Draft' && (
                  <button
                    onClick={() => handleDispatch(t.id)}
                    className="flex items-center gap-1.5 text-xs bg-blue-600/10 hover:bg-blue-600 text-blue-400 hover:text-white border border-blue-500/20 px-3 py-1.5 rounded-lg font-semibold transition-all"
                  >
                    <Play size={13} />
                    Dispatch
                  </button>
                )}
                {t.status === 'Dispatched' && (
                  <button
                    onClick={() => handleOpenComplete(t.id)}
                    className="flex items-center gap-1.5 text-xs bg-emerald-600/10 hover:bg-emerald-600 text-emerald-400 hover:text-white border border-emerald-500/20 px-3 py-1.5 rounded-lg font-semibold transition-all"
                  >
                    <CheckCircle size={13} />
                    Complete
                  </button>
                )}
                <button
                  onClick={() => handleCancel(t.id)}
                  className="flex items-center gap-1.5 text-xs bg-red-600/10 hover:bg-red-600 text-red-400 hover:text-white border border-red-500/20 px-3 py-1.5 rounded-lg font-semibold transition-all"
                >
                  <XCircle size={13} />
                  Cancel
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Plan Trip Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-xl shadow-2xl overflow-hidden animate-zoomIn">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
              <h3 className="text-base font-bold text-slate-100">Plan & Schedule Trip</h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-200">
                <XCircle size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateTrip} className="p-6 space-y-4">
              {error && (
                <div className="p-2.5 bg-red-500/10 border border-red-500/20 text-red-400 text-xs rounded-lg flex items-center gap-2">
                  <ShieldAlert size={16} />
                  {error}
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">Origin Source</label>
                  <input
                    type="text"
                    value={source}
                    onChange={(e) => setSource(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none"
                    placeholder="e.g. Warehouse 4"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">Destination</label>
                  <input
                    type="text"
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none"
                    placeholder="e.g. Seattle Hub"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">Select Available Vehicle</label>
                  <select
                    value={selectedVehicleId}
                    onChange={(e) => setSelectedVehicleId(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none"
                    required
                  >
                    <option value="">-- Choose Vehicle --</option>
                    {availableVehicles.map(v => (
                      <option key={v.id} value={v.id}>{v.name_model} ({v.registration_number}) [Cap: {v.max_load_capacity} kg]</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">Select Available Driver</label>
                  <select
                    value={selectedDriverId}
                    onChange={(e) => setSelectedDriverId(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none"
                    required
                  >
                    <option value="">-- Choose Driver --</option>
                    {availableDrivers.map(d => (
                      <option key={d.id} value={d.id}>{d.name} (Score: {d.safety_score})</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">Cargo Weight (kg)</label>
                  <input
                    type="number"
                    value={cargoWeight}
                    onChange={(e) => setCargoWeight(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none"
                    placeholder="e.g. 450"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">Distance (km)</label>
                  <input
                    type="number"
                    value={plannedDistance}
                    onChange={(e) => setPlannedDistance(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none"
                    placeholder="e.g. 120"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">Revenue (USD)</label>
                  <input
                    type="number"
                    value={revenue}
                    onChange={(e) => setRevenue(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none"
                    placeholder="e.g. 1500"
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
                  Plan Trip
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Complete Trip Modal */}
      {showCompleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-xl shadow-2xl overflow-hidden animate-zoomIn">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
              <h3 className="text-base font-bold text-slate-100">Log Trip Completion</h3>
              <button onClick={() => setShowCompleteModal(false)} className="text-slate-400 hover:text-slate-200">
                <XCircle size={18} />
              </button>
            </div>

            <form onSubmit={handleCompleteTrip} className="p-6 space-y-4">
              {error && (
                <div className="p-2.5 bg-red-500/10 border border-red-500/20 text-red-400 text-xs rounded-lg flex items-center gap-2">
                  <ShieldAlert size={16} />
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">Final Odometer (km)</label>
                <input
                  type="number"
                  value={finalOdometer}
                  onChange={(e) => setFinalOdometer(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none"
                  placeholder="Must be >= vehicle's current odometer"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">Fuel Consumed (liters)</label>
                <input
                  type="number"
                  value={fuelConsumed}
                  onChange={(e) => setFuelConsumed(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none"
                  placeholder="e.g. 25"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-3 mt-6 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowCompleteModal(false)}
                  className="bg-slate-850 hover:bg-slate-800 border border-slate-800 text-slate-300 px-4 py-2 rounded-lg text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-lg text-xs font-semibold shadow-lg"
                >
                  Complete Trip
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

import { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, ShieldAlert, Check, X } from 'lucide-react';

export default function Vehicles({ userRole }) {
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Form State
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [nameModel, setNameModel] = useState('');
  const [type, setType] = useState('Truck');
  const [region, setRegion] = useState('North');
  const [maxLoadCapacity, setMaxLoadCapacity] = useState('');
  const [odometer, setOdometer] = useState('');
  const [acquisitionCost, setAcquisitionCost] = useState('');
  const [status, setStatus] = useState('Available');

  const isManager = userRole === 'Fleet Manager';

  useEffect(() => {
    fetchVehicles();
  }, []);

  const fetchVehicles = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/vehicles', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!response.ok) throw new Error('Failed to load vehicles');
      const data = await response.json();
      setVehicles(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenAdd = () => {
    if (!isManager) return;
    setEditingId(null);
    setRegistrationNumber('');
    setNameModel('');
    setType('Truck');
    setRegion('North');
    setMaxLoadCapacity('');
    setOdometer('0');
    setAcquisitionCost('');
    setStatus('Available');
    setError('');
    setShowModal(true);
  };

  const handleOpenEdit = (v) => {
    if (!isManager) return;
    setEditingId(v.id);
    setRegistrationNumber(v.registration_number);
    setNameModel(v.name_model);
    setType(v.type);
    setRegion(v.region);
    setMaxLoadCapacity(v.max_load_capacity);
    setOdometer(v.odometer);
    setAcquisitionCost(v.acquisition_cost);
    setStatus(v.status);
    setError('');
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    // Client validations
    if (Number(maxLoadCapacity) <= 0) {
      setError('Max capacity must be greater than 0');
      return;
    }
    if (Number(odometer) < 0) {
      setError('Odometer cannot be negative');
      return;
    }
    if (Number(acquisitionCost) < 0) {
      setError('Acquisition cost cannot be negative');
      return;
    }

    const payload = {
      registration_number: registrationNumber,
      name_model: nameModel,
      type,
      region,
      max_load_capacity: Number(maxLoadCapacity),
      odometer: Number(odometer),
      acquisition_cost: Number(acquisitionCost),
      status
    };

    try {
      const token = localStorage.getItem('token');
      const method = editingId ? 'PUT' : 'POST';
      const endpoint = editingId ? `/api/vehicles/${editingId}` : '/api/vehicles';

      const response = await fetch(endpoint, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to save vehicle details');
      }

      setSuccess(editingId ? 'Vehicle details updated!' : 'New vehicle registered!');
      setShowModal(false);
      fetchVehicles();
      
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!isManager) return;
    if (!window.confirm('Are you sure you want to delete this vehicle from the registry?')) return;

    setError('');
    setSuccess('');

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/vehicles/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to delete vehicle');
      }

      setSuccess('Vehicle deleted successfully.');
      fetchVehicles();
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

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-100">Vehicle Registry</h2>
          <p className="text-slate-400 text-xs mt-1">Manage transport configurations, load attributes, and active locations.</p>
        </div>

        {isManager && (
          <button
            onClick={handleOpenAdd}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white px-4 py-2.5 rounded-lg text-xs font-semibold shadow-lg hover:shadow-blue-500/10 active:scale-95 transition-all"
          >
            <Plus size={16} />
            Register Vehicle
          </button>
        )}
      </div>

      {/* Alert Notices */}
      {success && (
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs rounded-lg">
          {success}
        </div>
      )}
      {error && !showModal && (
        <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-xs rounded-lg flex items-center gap-2">
          <ShieldAlert size={16} />
          {error}
        </div>
      )}

      {/* Grid List View */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {vehicles.map((v) => (
          <div key={v.id} className="bg-slate-900/40 border border-slate-800/80 rounded-xl p-5 backdrop-blur-md flex flex-col justify-between shadow-lg relative overflow-hidden">
            {/* Status indicator border */}
            <div className={`absolute top-0 left-0 w-full h-[3px] ${
              v.status === 'Available' ? 'bg-emerald-500' :
              v.status === 'On Trip' ? 'bg-blue-500' :
              v.status === 'In Shop' ? 'bg-amber-500' : 'bg-red-500'
            }`} />

            <div className="space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-200">{v.name_model}</h3>
                  <span className="text-xs text-slate-500 font-mono mt-0.5 block">{v.registration_number}</span>
                </div>
                <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider ${
                  v.status === 'Available' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                  v.status === 'On Trip' ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' :
                  v.status === 'In Shop' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                  'bg-red-500/10 text-red-400 border border-red-500/20'
                }`}>
                  {v.status}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-y-3 gap-x-2 border-t border-slate-800/60 pt-3 text-xs">
                <div>
                  <span className="text-slate-500 block">Class</span>
                  <span className="text-slate-300 font-medium">{v.type}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Region</span>
                  <span className="text-slate-300 font-medium">{v.region}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Load Capacity</span>
                  <span className="text-slate-300 font-medium">{v.max_load_capacity} kg</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Odometer</span>
                  <span className="text-slate-300 font-medium">{v.odometer} km</span>
                </div>
              </div>
            </div>

            {isManager && (
              <div className="flex items-center justify-end gap-3 mt-5 pt-3 border-t border-slate-800/60">
                <button
                  onClick={() => handleOpenEdit(v)}
                  className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200 transition-colors"
                >
                  <Edit2 size={14} />
                  Edit
                </button>
                <button
                  onClick={() => handleDelete(v.id)}
                  className="flex items-center gap-1.5 text-xs text-red-500/70 hover:text-red-400 transition-colors"
                >
                  <Trash2 size={14} />
                  Delete
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Dialog Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-xl shadow-2xl overflow-hidden animate-zoomIn">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
              <h3 className="text-base font-bold text-slate-100">
                {editingId ? 'Edit Vehicle Profile' : 'Register New Vehicle'}
              </h3>
              <button 
                onClick={() => setShowModal(false)} 
                className="text-slate-400 hover:text-slate-200"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {error && (
                <div className="p-2.5 bg-red-500/10 border border-red-500/20 text-red-400 text-xs rounded-lg">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">Registration Number</label>
                  <input
                    type="text"
                    value={registrationNumber}
                    onChange={(e) => setRegistrationNumber(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
                    placeholder="e.g. MH-12-AB-1234"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">Model / Description</label>
                  <input
                    type="text"
                    value={nameModel}
                    onChange={(e) => setNameModel(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
                    placeholder="e.g. Tata Ultra T.7"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">Vehicle Type</label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none"
                  >
                    <option value="Truck">Truck</option>
                    <option value="Van">Van</option>
                    <option value="Bus">Bus</option>
                    <option value="Sedan">Sedan</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">Region</label>
                  <select
                    value={region}
                    onChange={(e) => setRegion(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none"
                  >
                    <option value="North">North</option>
                    <option value="South">South</option>
                    <option value="East">East</option>
                    <option value="West">West</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">Max Load (kg)</label>
                  <input
                    type="number"
                    value={maxLoadCapacity}
                    onChange={(e) => setMaxLoadCapacity(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none"
                    placeholder="500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">Odometer (km)</label>
                  <input
                    type="number"
                    value={odometer}
                    onChange={(e) => setOdometer(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none"
                    placeholder="0"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">Acq. Cost (USD)</label>
                  <input
                    type="number"
                    value={acquisitionCost}
                    onChange={(e) => setAcquisitionCost(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none"
                    placeholder="35000"
                    required
                  />
                </div>
              </div>

              {editingId && (
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">Registry Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none"
                  >
                    <option value="Available">Available</option>
                    <option value="On Trip">On Trip</option>
                    <option value="In Shop">In Shop</option>
                    <option value="Retired">Retired</option>
                  </select>
                </div>
              )}

              <div className="flex items-center justify-end gap-3 mt-6 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="bg-slate-850 hover:bg-slate-800 border border-slate-800 text-slate-300 px-4 py-2 rounded-lg text-xs font-semibold transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg text-xs font-semibold shadow-lg transition-colors"
                >
                  {editingId ? 'Save Changes' : 'Register'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

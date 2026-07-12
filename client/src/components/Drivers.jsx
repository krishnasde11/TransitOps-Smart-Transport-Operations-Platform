import { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, ShieldAlert, Award, X } from 'lucide-react';

export default function Drivers({ userRole }) {
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Form State
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [licenseCategory, setLicenseCategory] = useState('Heavy Cargo');
  const [licenseExpiryDate, setLicenseExpiryDate] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [safetyScore, setSafetyScore] = useState(100);
  const [status, setStatus] = useState('Available');

  const isManager = userRole === 'Fleet Manager';
  const isSafetyOfficer = userRole === 'Safety Officer';
  const canMutate = isManager || isSafetyOfficer;

  useEffect(() => {
    fetchDrivers();
  }, []);

  const fetchDrivers = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/drivers', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!response.ok) throw new Error('Failed to load drivers profile');
      const data = await response.json();
      setDrivers(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenAdd = () => {
    if (!canMutate) return;
    setEditingId(null);
    setName('');
    setLicenseNumber('');
    setLicenseCategory('Heavy Cargo');
    setLicenseExpiryDate('');
    setContactNumber('');
    setSafetyScore(100);
    setStatus('Available');
    setError('');
    setShowModal(true);
  };

  const handleOpenEdit = (d) => {
    if (!canMutate) return;
    setEditingId(d.id);
    setName(d.name);
    setLicenseNumber(d.license_number);
    setLicenseCategory(d.license_category);
    
    // Formatting date to yyyy-MM-dd for HTML input
    const formattedDate = d.license_expiry_date ? d.license_expiry_date.split('T')[0] : '';
    setLicenseExpiryDate(formattedDate);
    
    setContactNumber(d.contact_number);
    setSafetyScore(d.safety_score);
    setStatus(d.status);
    setError('');
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (Number(safetyScore) < 0 || Number(safetyScore) > 100) {
      setError('Safety score must be between 0 and 100');
      return;
    }

    const payload = {
      name,
      license_number: licenseNumber,
      license_category: licenseCategory,
      license_expiry_date: licenseExpiryDate,
      contact_number: contactNumber,
      safety_score: Number(safetyScore),
      status
    };

    try {
      const token = localStorage.getItem('token');
      const method = editingId ? 'PUT' : 'POST';
      const endpoint = editingId ? `/api/drivers/${editingId}` : '/api/drivers';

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
        throw new Error(data.error || 'Failed to save driver details');
      }

      setSuccess(editingId ? 'Driver profile updated!' : 'New driver profile registered!');
      setShowModal(false);
      fetchDrivers();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!isManager) return; // Only Fleet Manager can delete
    if (!window.confirm('Are you sure you want to delete this driver?')) return;

    setError('');
    setSuccess('');

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/drivers/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to delete driver');
      }

      setSuccess('Driver deleted successfully.');
      fetchDrivers();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message);
      setTimeout(() => setError(''), 4000);
    }
  };

  // Helper check license compliance status
  const isLicenseValid = (expiryDate) => {
    const today = new Date().toISOString().split('T')[0];
    const expiry = new Date(expiryDate).toISOString().split('T')[0];
    return expiry >= today;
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
          <h2 className="text-xl font-bold text-slate-100">Driver Management</h2>
          <p className="text-slate-400 text-xs mt-1">Manage operator profiles, safety records, license expiry, and active compliance.</p>
        </div>

        {canMutate && (
          <button
            onClick={handleOpenAdd}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white px-4 py-2.5 rounded-lg text-xs font-semibold shadow-lg hover:shadow-blue-500/10 active:scale-95 transition-all"
          >
            <Plus size={16} />
            Register Driver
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

      {/* Drivers List Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {drivers.map((d) => {
          const validLicense = isLicenseValid(d.license_expiry_date);
          
          return (
            <div key={d.id} className="bg-slate-900/40 border border-slate-800/80 rounded-xl p-5 backdrop-blur-md flex flex-col justify-between shadow-lg relative overflow-hidden">
              <div className={`absolute top-0 left-0 w-full h-[3px] ${
                d.status === 'Available' ? 'bg-emerald-500' :
                d.status === 'On Trip' ? 'bg-blue-500' :
                d.status === 'Off Duty' ? 'bg-slate-600' : 'bg-red-500'
              }`} />

              <div className="space-y-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-base font-bold text-slate-200">{d.name}</h3>
                    <span className="text-xs text-slate-500 mt-0.5 block">Lic: {d.license_number}</span>
                  </div>
                  <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider ${
                    d.status === 'Available' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                    d.status === 'On Trip' ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' :
                    d.status === 'Off Duty' ? 'bg-slate-500/10 text-slate-400 border border-slate-500/20' :
                    'bg-red-500/10 text-red-400 border border-red-500/20'
                  }`}>
                    {d.status}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-y-3 gap-x-2 border-t border-slate-800/60 pt-3 text-xs">
                  <div>
                    <span className="text-slate-500 block">Class</span>
                    <span className="text-slate-300 font-medium">{d.license_category}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Expiry Date</span>
                    <span className={`font-semibold ${validLicense ? 'text-slate-300' : 'text-red-400'}`}>
                      {d.license_expiry_date ? d.license_expiry_date.split('T')[0] : 'N/A'}
                      {!validLicense && ' (Expired)'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Contact</span>
                    <span className="text-slate-300 font-medium">{d.contact_number}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Safety Record</span>
                    <span className="text-slate-300 font-bold flex items-center gap-1">
                      <Award size={13} className="text-amber-500" />
                      {d.safety_score} / 100
                    </span>
                  </div>
                </div>
              </div>

              {canMutate && (
                <div className="flex items-center justify-end gap-3 mt-5 pt-3 border-t border-slate-800/60">
                  <button
                    onClick={() => handleOpenEdit(d)}
                    className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200 transition-colors"
                  >
                    <Edit2 size={14} />
                    Edit
                  </button>
                  {isManager && (
                    <button
                      onClick={() => handleDelete(d.id)}
                      className="flex items-center gap-1.5 text-xs text-red-500/70 hover:text-red-400 transition-colors"
                    >
                      <Trash2 size={14} />
                      Delete
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Dialog Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-xl shadow-2xl overflow-hidden animate-zoomIn">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
              <h3 className="text-base font-bold text-slate-100">
                {editingId ? 'Edit Driver Profile' : 'Register Operator Profile'}
              </h3>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-200">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {error && (
                <div className="p-2.5 bg-red-500/10 border border-red-500/20 text-red-400 text-xs rounded-lg">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">Driver Full Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
                  placeholder="e.g. Alex Mercer"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">License Number</label>
                  <input
                    type="text"
                    value={licenseNumber}
                    onChange={(e) => setLicenseNumber(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none"
                    placeholder="e.g. DL-12345678"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">Contact Number</label>
                  <input
                    type="text"
                    value={contactNumber}
                    onChange={(e) => setContactNumber(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none"
                    placeholder="e.g. +91 98765 43210"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">License Class</label>
                  <select
                    value={licenseCategory}
                    onChange={(e) => setLicenseCategory(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none"
                  >
                    <option value="Heavy Cargo">Heavy Cargo</option>
                    <option value="Light Cargo">Light Cargo</option>
                    <option value="Passenger Transport">Passenger Transport</option>
                    <option value="Commercial">Commercial</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">License Expiry Date</label>
                  <input
                    type="date"
                    value={licenseExpiryDate}
                    onChange={(e) => setLicenseExpiryDate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">Safety Score (0 - 100)</label>
                  <input
                    type="number"
                    value={safetyScore}
                    onChange={(e) => setSafetyScore(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none"
                    placeholder="100"
                    required
                  />
                </div>
                {editingId && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5">Operator Status</label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none"
                    >
                      <option value="Available">Available</option>
                      <option value="On Trip">On Trip</option>
                      <option value="Off Duty">Off Duty</option>
                      <option value="Suspended">Suspended</option>
                    </select>
                  </div>
                )}
              </div>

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

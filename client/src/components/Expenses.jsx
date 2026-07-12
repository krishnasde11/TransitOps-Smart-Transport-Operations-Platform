import { useState, useEffect } from 'react';
import { ShieldAlert, Plus, DollarSign, Fuel, Filter, X } from 'lucide-react';

export default function Expenses({ userRole }) {
  const [expenses, setExpenses] = useState([]);
  const [fuelLogs, setFuelLogs] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Active Tab
  const [activeSubTab, setActiveSubTab] = useState('expenses'); // 'expenses' | 'fuel'

  // Custom Expense Form State
  const [showAddExpenseModal, setShowAddExpenseModal] = useState(false);
  const [expenseVehicleId, setExpenseVehicleId] = useState('');
  const [expenseType, setExpenseType] = useState('Tolls');
  const [expenseAmount, setExpenseAmount] = useState('');
  const [expenseDate, setExpenseDate] = useState('');
  const [expenseDescription, setExpenseDescription] = useState('');

  // Fuel Log Form State
  const [showAddFuelModal, setShowAddFuelModal] = useState(false);
  const [fuelVehicleId, setFuelVehicleId] = useState('');
  const [fuelLiters, setFuelLiters] = useState('');
  const [fuelCost, setFuelCost] = useState('');
  const [fuelDate, setFuelDate] = useState('');

  // Roles permission check
  const isManager = userRole === 'Fleet Manager';
  const isAnalyst = userRole === 'Financial Analyst';
  const canMutate = isManager || isAnalyst;

  useEffect(() => {
    fetchExpensesData();
  }, []);

  const fetchExpensesData = async () => {
    try {
      const token = localStorage.getItem('token');
      const [expensesRes, fuelRes, vehiclesRes] = await Promise.all([
        fetch('/api/expenses', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/expenses/fuel', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/vehicles', { headers: { 'Authorization': `Bearer ${token}` } })
      ]);

      if (!expensesRes.ok || !fuelRes.ok || !vehiclesRes.ok) {
        throw new Error('Failed to load transaction logs');
      }

      const expensesData = await expensesRes.json();
      const fuelData = await fuelRes.json();
      const vehiclesData = await vehiclesRes.json();

      setExpenses(expensesData);
      setFuelLogs(fuelData);
      setVehicles(vehiclesData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenExpense = () => {
    if (!canMutate) return;
    setExpenseVehicleId('');
    setExpenseType('Tolls');
    setExpenseAmount('');
    setExpenseDate(new Date().toISOString().split('T')[0]);
    setExpenseDescription('');
    setError('');
    setShowAddExpenseModal(true);
  };

  const handleCreateExpense = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (Number(expenseAmount) < 0) {
      setError('Amount cannot be negative');
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/expenses', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          vehicle_id: Number(expenseVehicleId),
          type: expenseType,
          amount: Number(expenseAmount),
          date: expenseDate,
          description: expenseDescription
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to record expense log');
      }

      setSuccess('Expense transaction logged successfully!');
      setShowAddExpenseModal(false);
      fetchExpensesData();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleOpenFuel = () => {
    if (!canMutate) return;
    setFuelVehicleId('');
    setFuelLiters('');
    setFuelCost('');
    setFuelDate(new Date().toISOString().split('T')[0]);
    setError('');
    setShowAddFuelModal(true);
  };

  const handleCreateFuel = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (Number(fuelLiters) <= 0 || Number(fuelCost) < 0) {
      setError('Liters must be greater than 0. Cost cannot be negative.');
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/expenses/fuel', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          vehicle_id: Number(fuelVehicleId),
          liters: Number(fuelLiters),
          cost: Number(fuelCost),
          date: fuelDate
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to record fuel log');
      }

      setSuccess('Fuel record logged successfully! Added to general expenses.');
      setShowAddFuelModal(false);
      fetchExpensesData();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message);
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
          <h2 className="text-xl font-bold text-slate-100">Financial Ledger</h2>
          <p className="text-slate-400 text-xs mt-1">Audit operational expenses, fuel costs, tolls, and maintenance expenditures.</p>
        </div>

        {canMutate && (
          <div className="flex items-center gap-3">
            <button
              onClick={handleOpenFuel}
              className="flex items-center gap-2 bg-slate-900 hover:bg-slate-850 border border-slate-800 text-slate-200 px-4 py-2.5 rounded-lg text-xs font-semibold shadow-lg transition-colors"
            >
              <Fuel size={15} className="text-blue-400" />
              Log Fuel Purchase
            </button>
            <button
              onClick={handleOpenExpense}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white px-4 py-2.5 rounded-lg text-xs font-semibold shadow-lg hover:shadow-blue-500/10 active:scale-95 transition-all"
            >
              <Plus size={16} />
              Log Expense
            </button>
          </div>
        )}
      </div>

      {/* Notices */}
      {success && (
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs rounded-lg">
          {success}
        </div>
      )}
      {error && !showAddExpenseModal && !showAddFuelModal && (
        <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-xs rounded-lg flex items-center gap-2">
          <ShieldAlert size={16} />
          {error}
        </div>
      )}

      {/* Tabs selectors */}
      <div className="flex border-b border-slate-800">
        <button
          onClick={() => setActiveSubTab('expenses')}
          className={`px-5 py-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-all ${
            activeSubTab === 'expenses' 
              ? 'border-blue-500 text-blue-400 font-semibold' 
              : 'border-transparent text-slate-450 hover:text-slate-200'
          }`}
        >
          Expense Logs
        </button>
        <button
          onClick={() => setActiveSubTab('fuel')}
          className={`px-5 py-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-all ${
            activeSubTab === 'fuel' 
              ? 'border-blue-500 text-blue-400 font-semibold' 
              : 'border-transparent text-slate-450 hover:text-slate-200'
          }`}
        >
          Fuel Fill Logs
        </button>
      </div>

      {/* Lists */}
      {activeSubTab === 'expenses' ? (
        <div className="bg-slate-900/40 border border-slate-800/80 rounded-xl overflow-hidden shadow-lg backdrop-blur-md">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-[10px] uppercase text-slate-400 tracking-wider font-semibold">
                  <th className="px-6 py-4">Vehicle</th>
                  <th className="px-6 py-4">Expense Type</th>
                  <th className="px-6 py-4">Amount</th>
                  <th className="px-6 py-4">Date</th>
                  <th className="px-6 py-4">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-xs text-slate-300">
                {expenses.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-8 text-center text-slate-500">
                      No expense logs stored.
                    </td>
                  </tr>
                ) : (
                  expenses.map((e) => (
                    <tr key={e.id} className="hover:bg-slate-900/30 transition-colors">
                      <td className="px-6 py-4 font-medium">
                        <span className="text-slate-200 block">{e.name_model}</span>
                        <span className="text-[10px] text-slate-500 font-mono">{e.registration_number}</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase ${
                          e.type === 'Fuel' ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' :
                          e.type === 'Maintenance' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                          e.type === 'Tolls' ? 'bg-violet-500/10 text-violet-400 border border-violet-500/20' :
                          'bg-slate-500/10 text-slate-400 border border-slate-500/20'
                        }`}>
                          {e.type}
                        </span>
                      </td>
                      <td className="px-6 py-4 font-mono font-semibold text-slate-200">${e.amount}</td>
                      <td className="px-6 py-4">{e.date ? e.date.split('T')[0] : 'N/A'}</td>
                      <td className="px-6 py-4 max-w-xs truncate">{e.description}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-slate-900/40 border border-slate-800/80 rounded-xl overflow-hidden shadow-lg backdrop-blur-md">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-[10px] uppercase text-slate-400 tracking-wider font-semibold">
                  <th className="px-6 py-4">Vehicle</th>
                  <th className="px-6 py-4">Quantity (Liters)</th>
                  <th className="px-6 py-4">Total Cost</th>
                  <th className="px-6 py-4">Price / Liter</th>
                  <th className="px-6 py-4">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-xs text-slate-300">
                {fuelLogs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-8 text-center text-slate-500">
                      No fuel purchases logged.
                    </td>
                  </tr>
                ) : (
                  fuelLogs.map((f) => {
                    const pricePerLiter = f.liters > 0 ? (f.cost / f.liters).toFixed(2) : 0;
                    return (
                      <tr key={f.id} className="hover:bg-slate-900/30 transition-colors">
                        <td className="px-6 py-4 font-medium">
                          <span className="text-slate-200 block">{f.name_model}</span>
                          <span className="text-[10px] text-slate-500 font-mono">{f.registration_number}</span>
                        </td>
                        <td className="px-6 py-4 font-mono">{f.liters} L</td>
                        <td className="px-6 py-4 font-mono font-semibold text-slate-200">${f.cost}</td>
                        <td className="px-6 py-4 font-mono text-slate-450">${pricePerLiter}/L</td>
                        <td className="px-6 py-4">{f.date ? f.date.split('T')[0] : 'N/A'}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Log Expense Dialog */}
      {showAddExpenseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-xl shadow-2xl overflow-hidden animate-zoomIn">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
              <h3 className="text-base font-bold text-slate-100 font-sans">Record Operations Expense</h3>
              <button onClick={() => setShowAddExpenseModal(false)} className="text-slate-400 hover:text-slate-200">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateExpense} className="p-6 space-y-4">
              {error && (
                <div className="p-2.5 bg-red-500/10 border border-red-500/20 text-red-400 text-xs rounded-lg">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">Select Vehicle</label>
                <select
                  value={expenseVehicleId}
                  onChange={(e) => setExpenseVehicleId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none"
                  required
                >
                  <option value="">-- Choose Vehicle --</option>
                  {vehicles.map(v => (
                    <option key={v.id} value={v.id}>{v.name_model} ({v.registration_number})</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">Expense Class</label>
                  <select
                    value={expenseType}
                    onChange={(e) => setExpenseType(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none"
                  >
                    <option value="Tolls">Tolls</option>
                    <option value="Maintenance">Maintenance</option>
                    <option value="Fuel">Fuel</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">Amount (USD)</label>
                  <input
                    type="number"
                    value={expenseAmount}
                    onChange={(e) => setExpenseAmount(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none"
                    placeholder="50"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">Date Incurred</label>
                <input
                  type="date"
                  value={expenseDate}
                  onChange={(e) => setExpenseDate(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">Description / Memo</label>
                <input
                  type="text"
                  value={expenseDescription}
                  onChange={(e) => setExpenseDescription(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none"
                  placeholder="e.g. Highway Toll tax receipt #908"
                />
              </div>

              <div className="flex items-center justify-end gap-3 mt-6 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddExpenseModal(false)}
                  className="bg-slate-850 hover:bg-slate-800 border border-slate-800 text-slate-300 px-4 py-2 rounded-lg text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg text-xs font-semibold shadow-lg"
                >
                  Confirm Expense
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Log Fuel Dialog */}
      {showAddFuelModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-xl shadow-2xl overflow-hidden animate-zoomIn">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
              <h3 className="text-base font-bold text-slate-100 font-sans">Log Fuel Purchase</h3>
              <button onClick={() => setShowAddFuelModal(false)} className="text-slate-400 hover:text-slate-200">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateFuel} className="p-6 space-y-4">
              {error && (
                <div className="p-2.5 bg-red-500/10 border border-red-500/20 text-red-400 text-xs rounded-lg">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">Select Vehicle</label>
                <select
                  value={fuelVehicleId}
                  onChange={(e) => setFuelVehicleId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none"
                  required
                >
                  <option value="">-- Choose Vehicle --</option>
                  {vehicles.map(v => (
                    <option key={v.id} value={v.id}>{v.name_model} ({v.registration_number})</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">Liters Purchased</label>
                  <input
                    type="number"
                    step="0.01"
                    value={fuelLiters}
                    onChange={(e) => setFuelLiters(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none"
                    placeholder="e.g. 50"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">Total Cost (USD)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={fuelCost}
                    onChange={(e) => setFuelCost(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none"
                    placeholder="e.g. 60"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">Purchase Date</label>
                <input
                  type="date"
                  value={fuelDate}
                  onChange={(e) => setFuelDate(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-3 mt-6 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddFuelModal(false)}
                  className="bg-slate-850 hover:bg-slate-800 border border-slate-800 text-slate-300 px-4 py-2 rounded-lg text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg text-xs font-semibold shadow-lg"
                >
                  Confirm Fuel Log
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

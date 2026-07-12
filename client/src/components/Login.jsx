import { useState } from 'react';

export default function Login({ onLoginSuccess }) {
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [isRegister, setIsRegister] = useState(false);
  const [role, setRole] = useState('Fleet Manager');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Password validation regex
  const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#])[A-Za-z\d@$!%*?&#]{8,}$/;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Frontend strict validation for password complexity
    if (isRegister) {
      const criteria = [];
      if (password.length < 8) criteria.push('At least 8 characters');
      if (!/[A-Z]/.test(password)) criteria.push('At least one uppercase letter (A-Z)');
      if (!/[a-z]/.test(password)) criteria.push('At least one lowercase letter (a-z)');
      if (!/\d/.test(password)) criteria.push('At least one number (0-9)');
      if (!/[@$!%*?&#]/.test(password)) criteria.push('At least one special character (@$!%*?&#)');

      if (criteria.length > 0) {
        setError(
          `Password is not eligible. It does not meet the following required criteria:\n• ${criteria.join('\n• ')}`
        );
        return;
      }
    }

    setLoading(true);

    const endpoint = isRegister ? '/api/auth/register' : '/api/auth/login';
    const payload = isRegister 
      ? { email, full_name: fullName, password, role } 
      : { email, password };

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Something went wrong');
      }

      if (isRegister) {
        setIsRegister(false);
        setFullName('');
        setPassword('');
        setError('Registration successful! Please sign in with your new credentials.');
      } else {
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        onLoginSuccess(data.user);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleMode = () => {
    setIsRegister(!isRegister);
    setError('');
    setEmail('');
    setFullName('');
    setPassword('');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 p-4 relative overflow-hidden">
      {/* Background ambient gradient */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(37,99,235,0.06),transparent_50%)] pointer-events-none" />
      
      <div className="w-full max-w-md bg-slate-900/60 backdrop-blur-xl border border-slate-800/80 rounded-2xl shadow-2xl p-8 relative z-10">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-blue-400 via-cyan-400 to-indigo-400 bg-clip-text text-transparent">
            TransitOps
          </h1>
          <p className="text-slate-400 text-sm mt-2 font-medium">
            Smart Transport Operations Platform
          </p>
        </div>

        {error && (
          <div className={`p-3.5 rounded-lg mb-6 text-xs border leading-relaxed whitespace-pre-line ${
            error.includes('successful') 
              ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
              : 'bg-red-500/10 border-red-500/20 text-red-400'
          }`}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {isRegister && (
            <div>
              <label className="block text-xs font-semibold text-slate-350 uppercase tracking-wider mb-2">
                Full Name
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full bg-slate-950/80 border border-slate-800 rounded-lg px-4 py-2.5 text-sm text-slate-100 placeholder-slate-550 focus:outline-none focus:border-blue-500 transition-colors"
                placeholder="e.g. John Doe"
                required
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-350 uppercase tracking-wider mb-2">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-slate-950/80 border border-slate-800 rounded-lg px-4 py-2.5 text-sm text-slate-100 placeholder-slate-550 focus:outline-none focus:border-blue-500 transition-colors"
              placeholder="e.g. user@transitops.com"
              required
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-xs font-semibold text-slate-350 uppercase tracking-wider">
                Password
              </label>
              {isRegister && (
                <span className="text-[9px] text-slate-500 uppercase tracking-wider font-semibold">
                  Strict Validation Active
                </span>
              )}
            </div>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-slate-950/80 border border-slate-800 rounded-lg px-4 py-2.5 text-sm text-slate-100 placeholder-slate-550 focus:outline-none focus:border-blue-500 transition-colors"
              placeholder="••••••••"
              required
            />

          </div>

          {isRegister && (
            <div>
              <label className="block text-xs font-semibold text-slate-350 uppercase tracking-wider mb-2">
                Operational Role
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full bg-slate-950/80 border border-slate-800 rounded-lg px-4 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-blue-500 transition-colors"
              >
                <option value="Fleet Manager">Fleet Manager</option>
                <option value="Driver">Driver</option>
                <option value="Safety Officer">Safety Officer</option>
                <option value="Financial Analyst">Financial Analyst</option>
              </select>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold text-sm rounded-lg py-3 shadow-lg hover:shadow-blue-500/20 active:scale-[0.98] transition-all disabled:opacity-50 mt-2"
          >
            {loading ? 'Please wait...' : isRegister ? 'Create Account' : 'Sign In'}
          </button>
        </form>

        <div className="mt-6 text-center text-xs text-slate-500">
          {isRegister ? (
            <p>
              Already have an account?{' '}
              <button 
                onClick={handleToggleMode} 
                className="text-blue-400 hover:underline font-medium focus:outline-none ml-0.5"
              >
                Sign in here
              </button>
            </p>
          ) : (
            <p>
              Don't have an account?{' '}
              <button 
                onClick={handleToggleMode} 
                className="text-blue-400 hover:underline font-medium focus:outline-none ml-0.5"
              >
                Register a new role
              </button>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

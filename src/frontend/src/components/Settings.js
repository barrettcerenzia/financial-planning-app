import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API = '';

export default function Settings() {
  const [settings, setSettings] = useState({
    current_age: 22,
    retirement_age: 65,
    return_rate_401k: 7.0,
    return_rate_roth: 7.0,
    return_rate_brokerage: 7.0,
    return_rate_hsa: 7.0,
    inflation_rate: 3.0,
  });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    axios.get(`${API}/api/settings`).then(r => setSettings(r.data));
  }, []);

  const handleChange = (key, value) => {
    setSettings(prev => ({ ...prev, [key]: parseFloat(value) }));
  };

  const handleSave = () => {
    axios.put(`${API}/api/settings`, settings).then(() => {
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    });
  };

  const fields = [
    { key: 'current_age', label: 'Current Age', suffix: 'years', step: 1 },
    { key: 'retirement_age', label: 'Target Retirement Age', suffix: 'years', step: 1 },
    { key: 'return_rate_401k', label: '401k Rate of Return', suffix: '%', step: 0.1 },
    { key: 'return_rate_roth', label: 'Roth IRA Rate of Return', suffix: '%', step: 0.1 },
    { key: 'return_rate_brokerage', label: 'Brokerage Rate of Return', suffix: '%', step: 0.1 },
    { key: 'return_rate_hsa', label: 'HSA Rate of Return', suffix: '%', step: 0.1 },
    { key: 'inflation_rate', label: 'Inflation Rate', suffix: '%', step: 0.1 },
  ];

  return (
    <div className="max-w-2xl mx-auto">
      <h2 className="text-2xl font-bold mb-6 text-white">Settings</h2>
      <div className="bg-gray-900 rounded-xl border border-gray-800 p-6 space-y-4">
        {fields.map(f => (
          <div key={f.key} className="flex items-center justify-between">
            <label className="text-gray-300 text-sm font-medium">{f.label}</label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                step={f.step}
                value={settings[f.key] ?? ''}
                onChange={e => handleChange(f.key, e.target.value)}
                className="w-24 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm text-right focus:outline-none focus:border-blue-500"
              />
              <span className="text-gray-500 text-sm w-8">{f.suffix}</span>
            </div>
          </div>
        ))}
        <div className="pt-4">
          <button
            onClick={handleSave}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-lg transition-colors"
          >
            {saved ? '✓ Saved!' : 'Save Settings'}
          </button>
        </div>
      </div>
    </div>
  );
}
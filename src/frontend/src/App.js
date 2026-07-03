import React, { useState } from 'react';
import Dashboard from './components/Dashboard';
import Plan from './components/Plan';
import Investments from './components/Investments';
import Settings from './components/Settings';

function App() {
  const [activePage, setActivePage] = useState('dashboard');

  const nav = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'plan', label: 'Plan' },
    { id: 'investments', label: 'Investments' },
    { id: 'settings', label: 'Settings' },
  ];

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      <nav className="bg-gray-900 border-b border-gray-800 px-6 py-4 flex items-center justify-between">
        <h1 className="text-xl font-bold text-white">dunqbox · Financial Planner</h1>
        <div className="flex gap-4">
          {nav.map(n => (
            <button
              key={n.id}
              onClick={() => setActivePage(n.id)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                activePage === n.id
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-400 hover:text-white hover:bg-gray-800'
              }`}
            >
              {n.label}
            </button>
          ))}
        </div>
      </nav>
      <main className="p-6">
        {activePage === 'dashboard' && <Dashboard />}
        {activePage === 'plan' && <Plan />}
        {activePage === 'investments' && <Investments />}
        {activePage === 'settings' && <Settings />}
      </main>
    </div>
  );
}

export default App;
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';

const API = '';

const ACCOUNTS = ['401k', 'Roth IRA', 'Brokerage', 'HSA'];

const COLORS = {
  '401k': '#3b82f6',
  'Roth IRA': '#10b981',
  'Brokerage': '#f59e0b',
  'HSA': '#ec4899',
};

function fmt(val) {
  return `$${Math.round(val).toLocaleString()}`;
}

export default function Investments() {
  const [settings, setSettings] = useState({
    current_age: 22, retirement_age: 65,
    return_rate_401k: 7, return_rate_roth: 7, return_rate_brokerage: 7, return_rate_hsa: 7
  });
  const [investmentRows, setInvestmentRows] = useState([]);
  const [chartData, setChartData] = useState([]);

  useEffect(() => {
    Promise.all([
      axios.get(`${API}/api/settings`),
      axios.get(`${API}/api/investments`),
    ]).then(([s, inv]) => {
      setSettings(s.data);
      setInvestmentRows(inv.data);
    });
  }, []);

  useEffect(() => {
    if (!settings.current_age) return;

    const startYear = new Date().getFullYear();
    const years = Math.max(0, settings.retirement_age - settings.current_age);
    const rates = {
      '401k': 1 + (settings.return_rate_401k / 100),
      'Roth IRA': 1 + (settings.return_rate_roth / 100),
      'Brokerage': 1 + (settings.return_rate_brokerage / 100),
      'HSA': 1 + (settings.return_rate_hsa / 100),
    };

    const balances = { '401k': 0, 'Roth IRA': 0, 'Brokerage': 0, 'HSA': 0 };
    const data = [];

    for (let i = 0; i < years; i++) {
      const year = startYear + i;
      const age = settings.current_age + i;

      ACCOUNTS.forEach(acc => {
        const row = investmentRows.find(r => r.year === year && r.account_type === acc);
        const contribution = row ? row.contribution : 0;
        balances[acc] = balances[acc] * rates[acc] + contribution;
      });

      data.push({
        age,
        year,
        '401k': Math.round(balances['401k']),
        'Roth IRA': Math.round(balances['Roth IRA']),
        'Brokerage': Math.round(balances['Brokerage']),
        'HSA': Math.round(balances['HSA']),
        total: Math.round(balances['401k'] + balances['Roth IRA'] + balances['Brokerage'] + balances['HSA']),
      });
    }

    setChartData(data);
  }, [settings, investmentRows]);

  const finalYear = chartData[chartData.length - 1];

  return (
    <div>
      <h2 className="text-2xl font-bold mb-6 text-white">Investment Growth</h2>

      {finalYear && (
        <div className="grid grid-cols-5 gap-4 mb-8">
          <div className="bg-gray-900 rounded-xl border border-gray-800 p-4">
            <div className="text-gray-500 text-xs uppercase tracking-wider mb-1">Net Worth at Retirement</div>
            <div className="text-2xl font-bold text-white">{fmt(finalYear.total)}</div>
          </div>
          <div className="bg-gray-900 rounded-xl border border-gray-800 p-4">
            <div className="text-gray-500 text-xs uppercase tracking-wider mb-1">401k Balance</div>
            <div className="text-2xl font-bold text-blue-400">{fmt(finalYear['401k'])}</div>
          </div>
          <div className="bg-gray-900 rounded-xl border border-gray-800 p-4">
            <div className="text-gray-500 text-xs uppercase tracking-wider mb-1">Roth IRA Balance</div>
            <div className="text-2xl font-bold text-emerald-400">{fmt(finalYear['Roth IRA'])}</div>
          </div>
          <div className="bg-gray-900 rounded-xl border border-gray-800 p-4">
            <div className="text-gray-500 text-xs uppercase tracking-wider mb-1">Brokerage Balance</div>
            <div className="text-2xl font-bold text-amber-400">{fmt(finalYear['Brokerage'])}</div>
          </div>
          <div className="bg-gray-900 rounded-xl border border-gray-800 p-4">
            <div className="text-gray-500 text-xs uppercase tracking-wider mb-1">HSA Balance</div>
            <div className="text-2xl font-bold text-pink-400">{fmt(finalYear['HSA'])}</div>
          </div>
        </div>
      )}

      <div className="bg-gray-900 rounded-xl border border-gray-800 p-6">
        <h3 className="text-lg font-semibold text-white mb-4">Net Worth Over Time</h3>
        <ResponsiveContainer width="100%" height={400}>
          <AreaChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
            <XAxis dataKey="age" stroke="#6b7280" tick={{ fill: '#9ca3af', fontSize: 12 }} />
            <YAxis stroke="#6b7280" tick={{ fill: '#9ca3af', fontSize: 12 }} tickFormatter={v => `$${(v/1000)}k`} />
            <Tooltip
              contentStyle={{ backgroundColor: '#111827', border: '1px solid #374151', borderRadius: '8px' }}
              labelStyle={{ color: '#f3f4f6' }}
              formatter={(value) => fmt(value)}
            />
            <Legend />
            <Area type="monotone" dataKey="401k" stackId="1" stroke={COLORS['401k']} fill={COLORS['401k']} fillOpacity={0.6} />
            <Area type="monotone" dataKey="Roth IRA" stackId="1" stroke={COLORS['Roth IRA']} fill={COLORS['Roth IRA']} fillOpacity={0.6} />
            <Area type="monotone" dataKey="Brokerage" stackId="1" stroke={COLORS['Brokerage']} fill={COLORS['Brokerage']} fillOpacity={0.6} />
            <Area type="monotone" dataKey="HSA" stackId="1" stroke={COLORS['HSA']} fill={COLORS['HSA']} fillOpacity={0.6} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
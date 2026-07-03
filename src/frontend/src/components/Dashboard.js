import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API = '';

function fmt(val) {
  return `$${Math.round(val).toLocaleString()}`;
}

export default function Dashboard() {
  const [settings, setSettings] = useState({ current_age: 22, retirement_age: 65 });
  const [income, setIncome] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [investments, setInvestments] = useState([]);

  useEffect(() => {
    Promise.all([
      axios.get(`${API}/api/settings`),
      axios.get(`${API}/api/income`),
      axios.get(`${API}/api/expenses`),
      axios.get(`${API}/api/investments`),
    ]).then(([s, i, e, inv]) => {
      setSettings(s.data);
      setIncome(i.data);
      setExpenses(e.data);
      setInvestments(inv.data);
    });
  }, []);

  const currentYear = new Date().getFullYear();
  const currentYearIncome = income.find(r => r.year === currentYear)?.amount || 0;
  const currentYearExpenses = expenses.filter(r => r.year === currentYear).reduce((s, r) => s + r.amount, 0);
  const currentYearInvestments = investments.filter(r => r.year === currentYear).reduce((s, r) => s + r.contribution, 0);
  const monthlyCashFlow = (currentYearIncome - currentYearExpenses - currentYearInvestments) / 12;
  const savingsRate = currentYearIncome > 0 ? ((currentYearInvestments / currentYearIncome) * 100).toFixed(1) : 0;
  const yearsToRetirement = settings.retirement_age - settings.current_age;

  // Calculate current net worth (sum of all contributions so far, simplified)
  const totalContributions = investments.reduce((s, r) => s + r.contribution, 0);

  const cards = [
    { label: 'Current Age', value: settings.current_age, suffix: '' },
    { label: 'Target Retirement Age', value: settings.retirement_age, suffix: '' },
    { label: 'Years to Retirement', value: yearsToRetirement, suffix: '' },
    { label: 'This Year Income', value: fmt(currentYearIncome), suffix: '' },
    { label: 'This Year Expenses', value: fmt(currentYearExpenses), suffix: '' },
    { label: 'Monthly Cash Flow', value: fmt(monthlyCashFlow), suffix: '/mo' },
    { label: 'Savings Rate', value: savingsRate, suffix: '%' },
    { label: 'Total Invested (lifetime)', value: fmt(totalContributions), suffix: '' },
  ];

  return (
    <div>
      <h2 className="text-2xl font-bold mb-6 text-white">Dashboard</h2>
      <div className="grid grid-cols-4 gap-4">
        {cards.map((c, i) => (
          <div key={i} className="bg-gray-900 rounded-xl border border-gray-800 p-5">
            <div className="text-gray-500 text-xs uppercase tracking-wider mb-2">{c.label}</div>
            <div className="text-2xl font-bold text-white">
              {c.value}{c.suffix}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8 bg-gray-900 rounded-xl border border-gray-800 p-6">
        <h3 className="text-lg font-semibold text-white mb-2">Quick Tips</h3>
        <ul className="text-gray-400 text-sm space-y-1">
          <li>• Head to the <span className="text-blue-400">Plan</span> tab to fill in your income, expenses, and contributions year by year</li>
          <li>• Adjust your rates of return in <span className="text-blue-400">Settings</span></li>
          <li>• View your projected growth in the <span className="text-blue-400">Investments</span> tab</li>
        </ul>
      </div>
    </div>
  );
}
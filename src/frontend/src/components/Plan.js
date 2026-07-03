import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { calculatePaycheck } from '../taxCalc';

const API = '';

const EXPENSE_CATEGORIES = [
  'Rent/Mortgage', 'Utilities', 'Food',
  'Gas', 'Insurance', 'Car', 'Misc Living', 'Student Loan'
];
const POST_TAX_INVESTMENT_CATEGORIES = ['Roth IRA', 'Brokerage'];
const PRETAX_INVESTMENT_CATEGORIES = ['401k', 'HSA'];

function fmt(val) {
  if (!val || val === 0) return '';
  return `$${Number(val).toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
}

function Cell({ value, onChange }) {
  const [editing, setEditing] = useState(false);
  const [local, setLocal] = useState(value || '');

  useEffect(() => setLocal(value || ''), [value]);

  if (editing) {
    return (
      <input
        autoFocus
        type="number"
        value={local}
        onChange={e => setLocal(e.target.value)}
        onBlur={() => { setEditing(false); onChange(parseFloat(local) || 0); }}
        onKeyDown={e => { if (e.key === 'Enter') { setEditing(false); onChange(parseFloat(local) || 0); } }}
        className="w-full bg-blue-900 border border-blue-500 rounded px-2 py-1 text-white text-sm text-right focus:outline-none"
      />
    );
  }

  return (
    <div
      onClick={() => setEditing(true)}
      className="cursor-pointer text-right text-sm px-2 py-1 rounded hover:bg-gray-700 text-gray-300 min-h-[28px]"
    >
      {fmt(value)}
    </div>
  );
}

function ReadOnlyCell({ value, colorClass = 'text-gray-400' }) {
  return (
    <div className={`text-right text-sm px-2 py-1 ${colorClass}`}>
      {fmt(value)}
    </div>
  );
}

export default function Plan() {
  const [settings, setSettings] = useState({ current_age: 22, retirement_age: 65 });
  const [income, setIncome] = useState({});
  const [expenses, setExpenses] = useState({});
  const [investments, setInvestments] = useState({});
  const [deductions, setDeductions] = useState({});

  const startYear = new Date().getFullYear();
  const years = Array.from(
    { length: Math.max(0, settings.retirement_age - settings.current_age) },
    (_, i) => ({ year: startYear + i, age: settings.current_age + i })
  );

  useEffect(() => {
    axios.get(`${API}/api/settings`).then(r => setSettings(r.data));
    axios.get(`${API}/api/income`).then(r => {
      const map = {};
      r.data.forEach(row => { map[row.year] = row; });
      setIncome(map);
    });
    axios.get(`${API}/api/expenses`).then(r => {
      const map = {};
      r.data.forEach(row => {
        if (!map[row.year]) map[row.year] = {};
        map[row.year][row.category] = row.amount;
      });
      setExpenses(map);
    });
    axios.get(`${API}/api/investments`).then(r => {
      const map = {};
      r.data.forEach(row => {
        if (!map[row.year]) map[row.year] = {};
        map[row.year][row.account_type] = row.contribution;
      });
      setInvestments(map);
    });
    axios.get(`${API}/api/deductions`).then(r => {
      const map = {};
      r.data.forEach(row => {
        if (!map[row.year]) map[row.year] = {};
        map[row.year][row.category] = row.amount;
      });
      setDeductions(map);
    });
  }, []);

  const updateIncome = (year, age, value) => {
    setIncome(prev => ({ ...prev, [year]: { ...prev[year], amount: value } }));
    axios.put(`${API}/api/income/${year}`, { year, age, amount: value, raise_pct: 3 });
  };

  const updateExpense = (year, age, category, value) => {
    setExpenses(prev => ({ ...prev, [year]: { ...prev[year], [category]: value } }));
    axios.put(`${API}/api/expenses/${year}`, { year, age, category, amount: value });
  };

  const updateInvestment = (year, age, account_type, value) => {
    setInvestments(prev => ({ ...prev, [year]: { ...prev[year], [account_type]: value } }));
    axios.put(`${API}/api/investments/${year}/${account_type}`, { year, age, account_type, contribution: value, employer_match: 0 });
  };

  const updateDeduction = (year, age, category, value) => {
    setDeductions(prev => ({ ...prev, [year]: { ...prev[year], [category]: value } }));
    axios.put(`${API}/api/deductions/${year}`, { year, age, category, amount: value });
  };

  // Copy previous year values into the current year
  const copyPreviousYear = (year, age, prevYear, prevAge) => {
    // Income
    const prevIncome = income[prevYear]?.amount || 0;
    if (prevIncome) updateIncome(year, age, prevIncome);

    // Pre-tax investments (401k, HSA)
    PRETAX_INVESTMENT_CATEGORIES.forEach(acc => {
      const val = investments[prevYear]?.[acc] || 0;
      if (val) updateInvestment(year, age, acc, val);
    });

    // Health Insurance deduction
    const prevInsurance = deductions[prevYear]?.['Health Insurance'] || 0;
    if (prevInsurance) updateDeduction(year, age, 'Health Insurance', prevInsurance);

    // Post-tax investments
    POST_TAX_INVESTMENT_CATEGORIES.forEach(acc => {
      const val = investments[prevYear]?.[acc] || 0;
      if (val) updateInvestment(year, age, acc, val);
    });

    // Expenses
    EXPENSE_CATEGORIES.forEach(cat => {
      const val = expenses[prevYear]?.[cat] || 0;
      if (val) updateExpense(year, age, cat, val);
    });
  };

  // Clear all values for a given year
  const clearYear = (year, age) => {
    updateIncome(year, age, 0);
    PRETAX_INVESTMENT_CATEGORIES.forEach(acc => updateInvestment(year, age, acc, 0));
    updateDeduction(year, age, 'Health Insurance', 0);
    POST_TAX_INVESTMENT_CATEGORIES.forEach(acc => updateInvestment(year, age, acc, 0));
    EXPENSE_CATEGORIES.forEach(cat => updateExpense(year, age, cat, 0));
  };

  const getPaycheckData = (year) => {
    const grossIncome = income[year]?.amount || 0;
    const ded = deductions[year] || {};
    const pretax401k = investments[year]?.['401k'] || 0;
    const pretaxHSA = investments[year]?.['HSA'] || 0;
    const pretaxInsurance = ded['Health Insurance'] || 0;

    return calculatePaycheck({
      grossIncome,
      pretax401k,
      pretaxHSA,
      pretaxInsurance,
      stateTaxRate: 0,
    });
  };

  const getTotalExpenses = (year) => {
    const exp = expenses[year] || {};
    return EXPENSE_CATEGORIES.reduce((sum, cat) => sum + (exp[cat] || 0), 0);
  };

  const getPostTaxInvestments = (year) => {
    const inv = investments[year] || {};
    return ['Roth IRA', 'Brokerage'].reduce((sum, acc) => sum + (inv[acc] || 0), 0);
  };

  const getRemaining = (year) => {
    const paycheck = getPaycheckData(year);
    return paycheck.takeHome - getTotalExpenses(year) - getPostTaxInvestments(year);
  };

  return (
    <div>
      <h2 className="text-2xl font-bold mb-6 text-white">Year by Year Plan</h2>
      <p className="text-gray-400 text-sm mb-4">Click any cell to edit. Use <span className="text-blue-400">Copy Prev</span> to copy the previous year forward. <span className="text-red-400">Clear</span> to wipe a column.</p>
      <div className="overflow-x-auto rounded-xl border border-gray-800">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="bg-gray-900 border-b border-gray-800">
              <th className="text-left px-4 py-3 text-gray-400 font-medium sticky left-0 bg-gray-900 w-44">Category</th>
              {years.map(({ year, age }) => (
                <th key={year} className="px-3 py-3 text-center text-gray-400 font-medium min-w-[90px]">
                  <div className="text-white font-bold">{age}</div>
                  <div className="text-xs text-gray-500">{year}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>

            {/* Total Income */}
            <tr className="bg-blue-950/30 border-b border-gray-800">
              <td className="px-4 py-2 text-blue-400 font-semibold sticky left-0 bg-blue-950/30">Total Income</td>
              {years.map(({ year, age }) => (
                <td key={year} className="px-1 py-1">
                  <Cell value={income[year]?.amount} onChange={v => updateIncome(year, age, v)} />
                </td>
              ))}
            </tr>

            {/* Pre-Tax Deductions */}
            <tr className="bg-gray-900/50">
              <td colSpan={years.length + 1} className="px-4 py-2 text-purple-400 font-semibold text-xs uppercase tracking-wider">Pre-Tax Deductions</td>
            </tr>
            <tr className="border-b border-gray-800/50 hover:bg-gray-800/30">
              <td className="px-4 py-1 text-gray-400 sticky left-0 bg-gray-950">401k Contribution</td>
              {years.map(({ year, age }) => (
                <td key={year} className="px-1 py-1">
                  <Cell value={investments[year]?.['401k']} onChange={v => updateInvestment(year, age, '401k', v)} />
                </td>
              ))}
            </tr>
            <tr className="border-b border-gray-800/50 hover:bg-gray-800/30">
              <td className="px-4 py-1 text-gray-400 sticky left-0 bg-gray-950">HSA Contribution</td>
              {years.map(({ year, age }) => (
                <td key={year} className="px-1 py-1">
                  <Cell value={investments[year]?.['HSA']} onChange={v => updateInvestment(year, age, 'HSA', v)} />
                </td>
              ))}
            </tr>
            <tr className="border-b border-gray-800/50 hover:bg-gray-800/30">
              <td className="px-4 py-1 text-gray-400 sticky left-0 bg-gray-950">Health Insurance</td>
              {years.map(({ year, age }) => (
                <td key={year} className="px-1 py-1">
                  <Cell value={deductions[year]?.['Health Insurance']} onChange={v => updateDeduction(year, age, 'Health Insurance', v)} />
                </td>
              ))}
            </tr>

            {/* Taxes */}
            <tr className="bg-gray-900/50">
              <td colSpan={years.length + 1} className="px-4 py-2 text-red-400 font-semibold text-xs uppercase tracking-wider">Taxes (Calculated)</td>
            </tr>
            <tr className="border-b border-gray-800/50">
              <td className="px-4 py-1 text-gray-500 sticky left-0 bg-gray-950">Federal Income Tax</td>
              {years.map(({ year }) => (
                <td key={year} className="px-1 py-1">
                  <ReadOnlyCell value={getPaycheckData(year).federalTax} colorClass="text-red-400" />
                </td>
              ))}
            </tr>
            <tr className="border-b border-gray-800/50">
              <td className="px-4 py-1 text-gray-500 sticky left-0 bg-gray-950">FICA (SS + Medicare)</td>
              {years.map(({ year }) => (
                <td key={year} className="px-1 py-1">
                  <ReadOnlyCell value={getPaycheckData(year).fica.total} colorClass="text-red-400" />
                </td>
              ))}
            </tr>
            <tr className="border-b border-gray-800/50">
              <td className="px-4 py-1 text-gray-500 sticky left-0 bg-gray-950">State Tax (WA = $0)</td>
              {years.map(({ year }) => (
                <td key={year} className="px-1 py-1">
                  <ReadOnlyCell value={getPaycheckData(year).stateTax} colorClass="text-red-400" />
                </td>
              ))}
            </tr>

            {/* Take Home Pay */}
            <tr className="bg-emerald-950/30 border-t-2 border-b border-gray-700">
              <td className="px-4 py-2 text-emerald-400 font-bold sticky left-0 bg-emerald-950/30">Take-Home Pay</td>
              {years.map(({ year }) => (
                <td key={year} className="px-2 py-2 text-right text-sm font-bold text-emerald-400">
                  {fmt(getPaycheckData(year).takeHome)}
                </td>
              ))}
            </tr>

            {/* Investments (Post-Tax) */}
            <tr className="bg-gray-900/50">
              <td colSpan={years.length + 1} className="px-4 py-2 text-green-400 font-semibold text-xs uppercase tracking-wider">Investments (Post-Tax)</td>
            </tr>
            {POST_TAX_INVESTMENT_CATEGORIES.map(acc => (
              <tr key={acc} className="border-b border-gray-800/50 hover:bg-gray-800/30">
                <td className="px-4 py-1 text-gray-400 sticky left-0 bg-gray-950">{acc}</td>
                {years.map(({ year, age }) => (
                  <td key={year} className="px-1 py-1">
                    <Cell value={investments[year]?.[acc]} onChange={v => updateInvestment(year, age, acc, v)} />
                  </td>
                ))}
              </tr>
            ))}

            {/* Expenses */}
            <tr className="bg-gray-900/50">
              <td colSpan={years.length + 1} className="px-4 py-2 text-amber-400 font-semibold text-xs uppercase tracking-wider">Expenses</td>
            </tr>
            {EXPENSE_CATEGORIES.map(cat => (
              <tr key={cat} className="border-b border-gray-800/50 hover:bg-gray-800/30">
                <td className="px-4 py-1 text-gray-400 sticky left-0 bg-gray-950">{cat}</td>
                {years.map(({ year, age }) => (
                  <td key={year} className="px-1 py-1">
                    <Cell value={expenses[year]?.[cat]} onChange={v => updateExpense(year, age, cat, v)} />
                  </td>
                ))}
              </tr>
            ))}

            {/* Total Expenses */}
            <tr className="bg-gray-900 border-t-2 border-gray-700">
              <td className="px-4 py-2 text-gray-300 font-semibold sticky left-0 bg-gray-900">Total Expenses</td>
              {years.map(({ year }) => (
                <td key={year} className="px-2 py-2 text-right text-sm text-red-400 font-medium">
                  {fmt(getTotalExpenses(year))}
                </td>
              ))}
            </tr>

            {/* Remaining */}
            <tr className="bg-gray-900 border-b border-gray-800">
              <td className="px-4 py-2 text-gray-300 font-semibold sticky left-0 bg-gray-900">Remaining</td>
              {years.map(({ year }) => {
                const rem = getRemaining(year);
                return (
                  <td key={year} className={`px-2 py-2 text-right text-sm font-bold ${rem >= 0 ? 'text-green-400' : 'text-red-500'}`}>
                    {fmt(rem)}
                  </td>
                );
              })}
            </tr>

            {/* Copy Prev / Clear buttons */}
            <tr className="bg-gray-950 border-t border-gray-700">
              <td className="px-4 py-2 text-gray-500 text-xs sticky left-0 bg-gray-950">Actions</td>
              {years.map(({ year, age }, i) => {
                const prevYear = i > 0 ? years[i - 1].year : null;
                const prevAge = i > 0 ? years[i - 1].age : null;
                return (
                  <td key={year} className="px-1 py-2 text-center">
                    <div className="flex flex-col gap-1">
                      {prevYear && (
                        <button
                          onClick={() => copyPreviousYear(year, age, prevYear, prevAge)}
                          className="text-xs bg-blue-900 hover:bg-blue-700 text-blue-300 rounded px-1 py-1 transition-colors"
                        >
                          Copy Prev
                        </button>
                      )}
                      <button
                        onClick={() => clearYear(year, age)}
                        className="text-xs bg-red-900 hover:bg-red-700 text-red-300 rounded px-1 py-1 transition-colors"
                      >
                        Clear
                      </button>
                    </div>
                  </td>
                );
              })}
            </tr>

          </tbody>
        </table>
      </div>
    </div>
  );
}
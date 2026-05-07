
import React, { useEffect, useMemo, useState } from "react";
import { PieChart, Pie, ResponsiveContainer, Tooltip, LineChart, Line, XAxis, YAxis, CartesianGrid } from "recharts";

const defaultHoldings = [
  { id: 1, ticker: "NVDA", name: "NVIDIA", targetPct: 25, shares: 10, avgCost: 110, price: 142, sector: "AI / Semiconductor" },
  { id: 2, ticker: "AMD", name: "Advanced Micro Devices", targetPct: 15, shares: 20, avgCost: 125, price: 158, sector: "AI / Semiconductor" },
  { id: 3, ticker: "GOOG", name: "Alphabet", targetPct: 15, shares: 12, avgCost: 145, price: 168, sector: "Big Tech" },
  { id: 4, ticker: "META", name: "Meta Platforms", targetPct: 15, shares: 8, avgCost: 430, price: 510, sector: "Big Tech" },
  { id: 5, ticker: "VOO", name: "Vanguard S&P 500 ETF", targetPct: 20, shares: 15, avgCost: 470, price: 520, sector: "Core ETF" },
  { id: 6, ticker: "IBIT", name: "Bitcoin ETF", targetPct: 10, shares: 30, avgCost: 38, price: 47, sector: "Crypto ETF" },
];

const performance = [
  { month: "Jan", value: 100000 },
  { month: "Feb", value: 104500 },
  { month: "Mar", value: 101200 },
  { month: "Apr", value: 108800 },
  { month: "May", value: 113700 },
  { month: "Jun", value: 119400 },
];

function App() {
  const [query, setQuery] = useState("");
  const [cashToInvest, setCashToInvest] = useState(() => {
    const saved = localStorage.getItem("cashToInvest");
    return saved ? Number(saved) : 100000;
  });
  const [holdings, setHoldings] = useState(() => {
    const saved = localStorage.getItem("holdings");
    return saved ? JSON.parse(saved) : defaultHoldings;
  });

  useEffect(() => {
    localStorage.setItem("holdings", JSON.stringify(holdings));
    localStorage.setItem("cashToInvest", String(cashToInvest));
  }, [holdings, cashToInvest]);

  const updateHolding = (id, field, value) => {
    setHoldings((prev) =>
      prev.map((h) =>
        h.id === id
          ? {
              ...h,
              [field]: ["targetPct", "shares", "avgCost", "price"].includes(field) ? Number(value) || 0 : value,
            }
          : h
      )
    );
  };

  const addHolding = () => {
    const nextId = Math.max(...holdings.map((h) => h.id), 0) + 1;
    setHoldings([
      ...holdings,
      { id: nextId, ticker: "NEW", name: "New Stock", targetPct: 0, shares: 0, avgCost: 0, price: 0, sector: "Custom" },
    ]);
  };

  const removeHolding = (id) => setHoldings((prev) => prev.filter((h) => h.id !== id));

  const resetPortfolio = () => {
    setHoldings(defaultHoldings);
    setCashToInvest(100000);
    setQuery("");
  };

  const filteredHoldings = holdings.filter(
    (h) =>
      h.ticker.toLowerCase().includes(query.toLowerCase()) ||
      h.name.toLowerCase().includes(query.toLowerCase()) ||
      h.sector.toLowerCase().includes(query.toLowerCase())
  );

  const enrich = (list) =>
    list.map((h) => {
      const marketValue = h.shares * h.price;
      const costBasis = h.shares * h.avgCost;
      const gain = marketValue - costBasis;
      const gainPct = costBasis ? gain / costBasis : 0;
      const targetDollar = cashToInvest * (h.targetPct / 100);
      const suggestedShares = h.price ? Math.floor(targetDollar / h.price) : 0;
      const suggestedCost = suggestedShares * h.price;
      return { ...h, marketValue, costBasis, gain, gainPct, targetDollar, suggestedShares, suggestedCost };
    });

  const enriched = useMemo(() => enrich(filteredHoldings), [filteredHoldings, cashToInvest]);
  const allEnriched = useMemo(() => enrich(holdings), [holdings, cashToInvest]);

  const totalValue = allEnriched.reduce((sum, h) => sum + h.marketValue, 0);
  const totalCost = allEnriched.reduce((sum, h) => sum + h.costBasis, 0);
  const totalGain = totalValue - totalCost;
  const totalGainPct = totalCost ? totalGain / totalCost : 0;
  const totalTargetPct = holdings.reduce((sum, h) => sum + Number(h.targetPct || 0), 0);
  const plannedInvested = allEnriched.reduce((sum, h) => sum + h.suggestedCost, 0);
  const unallocatedCash = cashToInvest - plannedInvested;

  const targetAllocation = allEnriched
    .filter((h) => h.targetDollar > 0)
    .map((h) => ({ name: h.ticker, value: h.targetDollar }));

  const formatCurrency = (n) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n || 0);

  const formatPercent = (n) => `${((n || 0) * 100).toFixed(2)}%`;

  return (
    <div className="page">
      <div className="container">
        <header className="header">
          <div>
            <p className="eyebrow">Personal Investing Dashboard</p>
            <h1>Bowen's Stock Portfolio</h1>
            <p className="subtitle">
              Input target percentages, costs, shares, and prices. The dashboard calculates allocation, gain/loss, and suggested shares.
            </p>
          </div>
          <div className="buttonRow">
            <button className="primaryButton" onClick={addHolding}>Add Stock</button>
            <button className="ghostButton" onClick={resetPortfolio}>Reset</button>
          </div>
        </header>

        <section className="card controls">
          <div>
            <label>Cash available to invest</label>
            <input type="number" value={cashToInvest} onChange={(e) => setCashToInvest(Number(e.target.value) || 0)} />
          </div>
          <div>
            <p className="muted">Target allocation total</p>
            <p className={totalTargetPct === 100 ? "bigMetric" : "bigMetric warning"}>{totalTargetPct.toFixed(2)}%</p>
            <p className="small">Best practice: make this exactly 100%.</p>
          </div>
          <div>
            <p className="muted">Planned invested / unallocated cash</p>
            <p className="bigMetric">{formatCurrency(plannedInvested)}</p>
            <p className="small">Unallocated: {formatCurrency(unallocatedCash)}</p>
          </div>
        </section>

        <section className="metricGrid">
          <div className="card metricCard">
            <p className="muted">Current Portfolio Value</p>
            <p className="metric">{formatCurrency(totalValue)}</p>
          </div>
          <div className="card metricCard">
            <p className="muted">Total Gain / Loss</p>
            <p className="metric">{formatCurrency(totalGain)}</p>
            <p className="small">{formatPercent(totalGainPct)}</p>
          </div>
          <div className="card metricCard">
            <p className="muted">Number of Holdings</p>
            <p className="metric">{holdings.length}</p>
          </div>
        </section>

        <section className="chartGrid">
          <div className="card chartCard wide">
            <h2>Portfolio Value Trend</h2>
            <div className="chartBox">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={performance}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip formatter={(value) => formatCurrency(value)} />
                  <Line type="monotone" dataKey="value" strokeWidth={3} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card chartCard">
            <h2>Target Allocation</h2>
            <div className="chartBox">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={targetAllocation} dataKey="value" nameKey="name" outerRadius={100} label />
                  <Tooltip formatter={(value) => formatCurrency(value)} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>

        <section className="card tableCard">
          <div className="tableHeader">
            <h2>Editable Holdings</h2>
            <input className="searchInput" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search ticker, company, or sector" />
          </div>

          <div className="tableWrap">
            <table>
              <thead>
                <tr>
                  <th>Ticker</th>
                  <th>Company</th>
                  <th>Sector</th>
                  <th>Target %</th>
                  <th>Shares</th>
                  <th>Avg Cost</th>
                  <th>Current Price</th>
                  <th>Target $</th>
                  <th>Suggested Shares</th>
                  <th>Market Value</th>
                  <th>Gain / Loss</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {enriched.map((h) => (
                  <tr key={h.id}>
                    <td><input value={h.ticker} onChange={(e) => updateHolding(h.id, "ticker", e.target.value.toUpperCase())} /></td>
                    <td><input value={h.name} onChange={(e) => updateHolding(h.id, "name", e.target.value)} /></td>
                    <td><input value={h.sector} onChange={(e) => updateHolding(h.id, "sector", e.target.value)} /></td>
                    <td><input type="number" value={h.targetPct} onChange={(e) => updateHolding(h.id, "targetPct", e.target.value)} /></td>
                    <td><input type="number" value={h.shares} onChange={(e) => updateHolding(h.id, "shares", e.target.value)} /></td>
                    <td><input type="number" value={h.avgCost} onChange={(e) => updateHolding(h.id, "avgCost", e.target.value)} /></td>
                    <td><input type="number" value={h.price} onChange={(e) => updateHolding(h.id, "price", e.target.value)} /></td>
                    <td>{formatCurrency(h.targetDollar)}</td>
                    <td>{h.suggestedShares}</td>
                    <td>{formatCurrency(h.marketValue)}</td>
                    <td>{formatCurrency(h.gain)} <span className="small">({formatPercent(h.gainPct)})</span></td>
                    <td><button className="deleteButton" onClick={() => removeHolding(h.id)}>Delete</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}

export default App;

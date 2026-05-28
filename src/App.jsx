import { useState, useEffect, useMemo } from 'react';
import { 
  Search, 
  Check, 
  AlertTriangle, 
  ChevronDown, 
  ChevronUp, 
  RefreshCw, 
  Award,
  Info
} from 'lucide-react';
import { fetchCapitalGains, fetchHoldings, fetchDemoHoldings } from './mockApi';
import SkeletonLoader from './components/SkeletonLoader';
import './TaxDashboard.css';

function App() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // API Raw Data
  const [initialCapitalGains, setInitialCapitalGains] = useState(null);
  const [holdings, setHoldings] = useState([]);
  
  // UI & Table States
  const [portfolioMode, setPortfolioMode] = useState('baseline'); // 'baseline' or 'demo'
  const [selectedIndices, setSelectedIndices] = useState(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all'); // 'all', 'losses', 'profits', 'stcg', 'ltcg'
  const [sortConfig, setSortConfig] = useState({ key: 'loss', direction: 'desc' }); // sorting key
  const [viewAll, setViewAll] = useState(false);
  
  // Action States
  // Execution is fully automatic and inline now

  // Fetch data on mount & when portfolio mode changes
  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        
        // Load initial capital gains only once on mount, or keep it loaded
        const gainsPromise = initialCapitalGains ? Promise.resolve(initialCapitalGains) : fetchCapitalGains();
        
        // Load appropriate holdings based on mode
        const holdingsPromise = portfolioMode === 'baseline' ? fetchHoldings() : fetchDemoHoldings();
        
        const [gainsData, holdingsData] = await Promise.all([
          gainsPromise,
          holdingsPromise
        ]);
        
        setInitialCapitalGains(gainsData);
        setHoldings(holdingsData);
        
        // Auto-select assets that are harvestable losses on load for preview!
        const initialLossIndices = new Set();
        holdingsData.forEach((holding, idx) => {
          if (holding.stcg.gain < 0 || holding.ltcg.gain < 0) {
            initialLossIndices.add(idx);
          }
        });
        setSelectedIndices(initialLossIndices);
        
        setError(null);
      } catch (err) {
        console.error("Error loading mock APIs:", err);
        setError("Failed to fetch tax holdings and capital gains. Please refresh and try again.");
      } finally {
        setLoading(false);
      }
    }
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [portfolioMode]);

  // Pre-Harvesting Capital Gains Calculations (Left Card)
  const preHarvest = useMemo(() => {
    if (!initialCapitalGains) return null;
    const { stcg, ltcg } = initialCapitalGains.capitalGains;
    
    const netStcg = stcg.profits - stcg.losses;
    const netLtcg = ltcg.profits - ltcg.losses;
    const realised = netStcg + netLtcg;

    return {
      stcg: { ...stcg, net: netStcg },
      ltcg: { ...ltcg, net: netLtcg },
      realised
    };
  }, [initialCapitalGains]);

  // Post-Harvesting Capital Gains Calculations (Right Card)
  const postHarvest = useMemo(() => {
    if (!initialCapitalGains || holdings.length === 0) return null;
    
    // Start with pre-harvesting profits and losses
    let stcgProfits = initialCapitalGains.capitalGains.stcg.profits;
    let stcgLosses = initialCapitalGains.capitalGains.stcg.losses;
    let ltcgProfits = initialCapitalGains.capitalGains.ltcg.profits;
    let ltcgLosses = initialCapitalGains.capitalGains.ltcg.losses;

    // Apply adjustments based on checked rows in the holdings list
    holdings.forEach((holding, idx) => {
      if (selectedIndices.has(idx)) {
        // Short-term gains
        const stGain = holding.stcg.gain || 0;
        if (stGain > 0) {
          stcgProfits += stGain;
        } else if (stGain < 0) {
          stcgLosses += Math.abs(stGain);
        }

        // Long-term gains
        const ltGain = holding.ltcg.gain || 0;
        if (ltGain > 0) {
          ltcgProfits += ltGain;
        } else if (ltGain < 0) {
          ltcgLosses += Math.abs(ltGain);
        }
      }
    });

    const netStcg = stcgProfits - stcgLosses;
    const netLtcg = ltcgProfits - ltcgLosses;
    const realised = netStcg + netLtcg;

    return {
      stcg: { profits: stcgProfits, losses: stcgLosses, net: netStcg },
      ltcg: { profits: ltcgProfits, losses: ltcgLosses, net: netLtcg },
      realised
    };
  }, [initialCapitalGains, holdings, selectedIndices]);

  // Tax Savings Calculation
  // Assumption: Standard 30% flat tax on STCG (typical for some crypto tax brackets) and 15% flat tax on LTCG
  const taxSavings = useMemo(() => {
    if (!preHarvest || !postHarvest) return { gainsDiff: 0, cashSaved: 0, showSavings: false };
    
    const gainsDiff = preHarvest.realised - postHarvest.realised;
    const showSavings = preHarvest.realised > postHarvest.realised;
    
    // Exact Tax Math
    const preTaxStcg = Math.max(0, preHarvest.stcg.net) * 0.30;
    const preTaxLtcg = Math.max(0, preHarvest.ltcg.net) * 0.15;
    const preTotalTax = preTaxStcg + preTaxLtcg;

    const postTaxStcg = Math.max(0, postHarvest.stcg.net) * 0.30;
    const postTaxLtcg = Math.max(0, postHarvest.ltcg.net) * 0.15;
    const postTotalTax = postTaxStcg + postTaxLtcg;

    const cashSaved = Math.max(0, preTotalTax - postTotalTax);

    return {
      gainsDiff,
      cashSaved,
      showSavings
    };
  }, [preHarvest, postHarvest]);

  // Checkbox row toggler
  const handleToggleRow = (idx) => {
    const updated = new Set(selectedIndices);
    if (updated.has(idx)) {
      updated.delete(idx);
    } else {
      updated.add(idx);
      setViewAll(false); // Automatically collapse list to 4 rows upon selection
    }
    setSelectedIndices(updated);
  };

  // Search & Filters & Sorting logic
  const filteredAndSortedHoldings = useMemo(() => {
    if (holdings.length === 0) return [];
    
    // 1. Search Query
    let result = holdings.map((h, originalIndex) => ({ ...h, originalIndex }));
    
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      result = result.filter(h => 
        h.coin.toLowerCase().includes(q) || 
        h.coinName.toLowerCase().includes(q)
      );
    }

    // 2. Filter Category Tab
    if (activeFilter === 'losses') {
      result = result.filter(h => h.stcg.gain < 0 || h.ltcg.gain < 0);
    } else if (activeFilter === 'profits') {
      result = result.filter(h => h.stcg.gain > 0 || h.ltcg.gain > 0);
    } else if (activeFilter === 'stcg') {
      result = result.filter(h => h.stcg.balance > 0 || h.stcg.gain !== 0);
    } else if (activeFilter === 'ltcg') {
      result = result.filter(h => h.ltcg.balance > 0 || h.ltcg.gain !== 0);
    }

    // 3. Sorting
    if (sortConfig.key) {
      result.sort((a, b) => {
        let valA, valB;
        
        switch (sortConfig.key) {
          case 'asset':
            valA = a.coin.toLowerCase();
            valB = b.coin.toLowerCase();
            break;
          case 'holdings':
            valA = a.totalHolding * a.currentPrice;
            valB = b.totalHolding * b.currentPrice;
            break;
          case 'price':
            valA = a.currentPrice;
            valB = b.currentPrice;
            break;
          case 'stcg':
            valA = a.stcg.gain;
            valB = b.stcg.gain;
            break;
          case 'ltcg':
            valA = a.ltcg.gain;
            valB = b.ltcg.gain;
            break;
          case 'loss':
            // Custom sort to float the largest harvestable losses to the top
            valA = Math.min(0, a.stcg.gain) + Math.min(0, a.ltcg.gain);
            valB = Math.min(0, b.stcg.gain) + Math.min(0, b.ltcg.gain);
            break;
          default:
            valA = 0;
            valB = 0;
        }

        if (valA < valB) return sortConfig.direction === 'asc' ? -1 : 1;
        if (valA > valB) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }

    return result;
  }, [holdings, searchQuery, activeFilter, sortConfig]);

  // Visible rows list based on "View All" toggle (collapsed to 4 items by default)
  const visibleHoldings = useMemo(() => {
    if (viewAll) return filteredAndSortedHoldings;
    return filteredAndSortedHoldings.slice(0, 4);
  }, [filteredAndSortedHoldings, viewAll]);

  // Master Select All visible rows toggle
  const isAllVisibleSelected = useMemo(() => {
    if (visibleHoldings.length === 0) return false;
    return visibleHoldings.every(h => selectedIndices.has(h.originalIndex));
  }, [visibleHoldings, selectedIndices]);

  const handleToggleSelectAllVisible = () => {
    const updated = new Set(selectedIndices);
    if (isAllVisibleSelected) {
      // Deselect all visible
      visibleHoldings.forEach(h => {
        updated.delete(h.originalIndex);
      });
    } else {
      // Select all visible
      visibleHoldings.forEach(h => {
        updated.add(h.originalIndex);
      });
      setViewAll(false); // Automatically collapse list to 4 rows upon selection
    }
    setSelectedIndices(updated);
  };

  // Sort requester helper
  const requestSort = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  // Simulated Harvest Action trigger is now fully automatic upon selection

  // Numeric Formatter helper
  const formatCurrency = (val) => {
    if (val === undefined || val === null) return '₹0.00';
    return '₹' + Number(val).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  };

  const formatCoinAmount = (val) => {
    if (val === 0) return '0';
    if (Math.abs(val) < 1e-6) return val.toExponential(4);
    return Number(val).toLocaleString('en-IN', {
      maximumFractionDigits: 6
    });
  };

  if (loading) {
    return (
      <div className="dashboard-container">
        <div className="dashboard-header">
          <div className="header-title-section">
            <h1>Tax Loss Harvesting Engine</h1>
            <p>Gathering ledger data & initialising tax sheet simulations...</p>
          </div>
        </div>
        <SkeletonLoader />
      </div>
    );
  }

  if (error) {
    return (
      <div className="dashboard-container" style={{ textAlign: 'center', paddingTop: '80px' }}>
        <AlertTriangle size={60} color="#f43f5e" style={{ marginBottom: '20px' }} />
        <h2 style={{ color: '#fff', marginBottom: '12px' }}>Initialization Failed</h2>
        <p style={{ color: 'var(--text-muted)', maxWidth: '480px', margin: '0 auto 24px auto' }}>{error}</p>
        <button onClick={() => window.location.reload()} className="btn-primary">
          <RefreshCw size={16} /> Retry Fetching APIs
        </button>
      </div>
    );
  }

  return (
    <div className="dashboard-container">
      {/* Top Header */}
      <header className="dashboard-header">
        <div className="header-title-section">
          <h1>Tax Loss Harvesting Portal</h1>
          <p>Simulate token liquidations to offset capital gains liability & capture tax savings in real-time.</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button 
            className="btn-toggle-view"
            style={{ 
              background: portfolioMode === 'demo' ? 'linear-gradient(90deg, #6366f1 0%, #4f46e5 100%)' : 'rgba(255,255,255,0.05)',
              border: portfolioMode === 'demo' ? 'none' : '1px solid var(--border-color)',
              color: '#fff',
              boxShadow: portfolioMode === 'demo' ? '0 0 15px rgba(99, 102, 241, 0.4)' : 'none',
              padding: '8px 16px',
              borderRadius: '20px',
              fontSize: '12px',
              fontWeight: '700',
              cursor: 'pointer'
            }}
            onClick={() => {
              setPortfolioMode(portfolioMode === 'baseline' ? 'demo' : 'baseline');
              setActiveFilter('all');
            }}
          >
            {portfolioMode === 'baseline' ? '⚡ Switch to High-Savings Demo' : '↩ Switch to Baseline Ledger'}
          </button>
          <div className="header-badge">
            <span className="header-badge-dot"></span>
            <span>Simulation Active</span>
          </div>
        </div>
      </header>

      {/* Main Dual Cards Grid */}
      <div className="dashboard-grid">
        {/* Pre-Harvesting Card (Left) */}
        <div className="gain-card pre-harvest">
          <div className="card-header-row">
            <h2>Pre-Harvesting Status</h2>
            <span className="badge-tag">Gains API Baseline</span>
          </div>

          <div className="gains-row">
            {/* STCG */}
            <div className="gain-item-box">
              <span className="label">Short-Term (STCG)</span>
              <span className={`value ${preHarvest.stcg.net >= 0 ? 'profit' : 'loss'}`}>
                {formatCurrency(preHarvest.stcg.net)}
              </span>
              <div className="net-subtext">
                Profits: {formatCurrency(preHarvest.stcg.profits)} <br />
                Losses: {formatCurrency(preHarvest.stcg.losses)}
              </div>
            </div>

            {/* LTCG */}
            <div className="gain-item-box">
              <span className="label">Long-Term (LTCG)</span>
              <span className={`value ${preHarvest.ltcg.net >= 0 ? 'profit' : 'loss'}`}>
                {formatCurrency(preHarvest.ltcg.net)}
              </span>
              <div className="net-subtext">
                Profits: {formatCurrency(preHarvest.ltcg.profits)} <br />
                Losses: {formatCurrency(preHarvest.ltcg.losses)}
              </div>
            </div>
          </div>

          <hr className="card-divider" />

          <div className="card-total-panel">
            <span className="label">Realised Capital Gains:</span>
            <span className="value">{formatCurrency(preHarvest.realised)}</span>
          </div>
        </div>

        {/* After Harvesting Card (Right) */}
        <div className="gain-card post-harvest">
          <div className="card-header-row">
            <h2>After Harvesting View</h2>
            <span className="badge-tag">Simulated Matrix</span>
          </div>

          <div className="gains-row">
            {/* STCG */}
            <div className="gain-item-box">
              <span className="label">Short-Term (STCG)</span>
              <span className={`value ${postHarvest.stcg.net >= 0 ? 'profit' : 'loss'}`}>
                {formatCurrency(postHarvest.stcg.net)}
              </span>
              <div className="net-subtext">
                Profits: {formatCurrency(postHarvest.stcg.profits)} <br />
                Losses: {formatCurrency(postHarvest.stcg.losses)}
              </div>
            </div>

            {/* LTCG */}
            <div className="gain-item-box">
              <span className="label">Long-Term (LTCG)</span>
              <span className={`value ${postHarvest.ltcg.net >= 0 ? 'profit' : 'loss'}`}>
                {formatCurrency(postHarvest.ltcg.net)}
              </span>
              <div className="net-subtext">
                Profits: {formatCurrency(postHarvest.ltcg.profits)} <br />
                Losses: {formatCurrency(postHarvest.ltcg.losses)}
              </div>
            </div>
          </div>

          <hr className="card-divider" />

          <div className="card-total-panel">
            <span className="label">Realised Capital Gains:</span>
            <span className="value">{formatCurrency(postHarvest.realised)}</span>
          </div>

          {/* Conditional Real-Time Savings Banner */}
          {taxSavings.showSavings && (
            <div className="savings-alert-box">
              <div className="savings-header">
                <span className="savings-badge-pulse">SAVINGS LOCKED</span>
                <span>You're going to save {formatCurrency(taxSavings.gainsDiff)} on gains!</span>
              </div>
              <div className="savings-desc">
                This dynamic harvest reduces your estimated capital tax liability by ~<strong>{formatCurrency(taxSavings.cashSaved)}</strong>.
              </div>
            </div>
          )}

          {/* Inline Simulated Tax Harvest Breakdown */}
          {selectedIndices.size > 0 ? (
            <div className="inline-harvest-summary" style={{ marginTop: '20px', borderTop: '1px dashed rgba(255,255,255,0.15)', paddingTop: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <span style={{ fontSize: '13px', fontWeight: '700', color: '#a5b4fc', textTransform: 'uppercase', letterSpacing: '0.5px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Award size={14} style={{ color: 'var(--green-gain)' }} /> Simulated Tax Harvest ({selectedIndices.size})
                </span>
                <button 
                  onClick={() => setSelectedIndices(new Set())}
                  style={{ 
                    background: 'rgba(244, 63, 94, 0.1)', 
                    border: '1px solid rgba(244, 63, 94, 0.2)', 
                    color: 'var(--red-loss)', 
                    fontSize: '11px', 
                    fontWeight: '700',
                    padding: '4px 8px', 
                    borderRadius: '4px', 
                    cursor: 'pointer',
                    transition: 'all 0.2s' 
                  }}
                  onMouseOver={(e) => { e.currentTarget.style.background = 'rgba(244, 63, 94, 0.2)'; }}
                  onMouseOut={(e) => { e.currentTarget.style.background = 'rgba(244, 63, 94, 0.1)'; }}
                >
                  Reset
                </button>
              </div>

              <div className="modal-summary-grid" style={{ background: 'rgba(0,0,0,0.2)', padding: '12px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)', marginBottom: '12px' }}>
                <div className="summary-row" style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', padding: '6px 0', color: 'var(--text-muted)' }}>
                  <span>Pre-Harvest Net:</span>
                  <span style={{ color: '#fff' }}>{formatCurrency(preHarvest.realised)}</span>
                </div>
                <div className="summary-row" style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', padding: '6px 0', color: 'var(--text-muted)', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                  <span>Post-Harvest Net:</span>
                  <span style={{ color: '#fff' }}>{formatCurrency(postHarvest.realised)}</span>
                </div>
                <div className="summary-row" style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', padding: '6px 0', color: 'var(--text-muted)', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                  <span>Gains Offset:</span>
                  <span style={{ color: 'var(--red-loss)', fontWeight: '700' }}>-{formatCurrency(taxSavings.gainsDiff)}</span>
                </div>
                {taxSavings.showSavings && (
                  <div className="summary-row savings" style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', padding: '6px 0', color: 'var(--green-gain)', fontWeight: '700', borderTop: '1px solid rgba(16, 185, 129, 0.15)' }}>
                    <span>Tax Liability Saved:</span>
                    <span>{formatCurrency(taxSavings.cashSaved)}</span>
                  </div>
                )}
              </div>
              <p style={{ color: '#fcd34d', fontSize: '10px', lineHeight: '1.4', background: 'rgba(245,158,11,0.06)', border: '1px solid rgba(245,158,11,0.2)', padding: '8px 10px', borderRadius: '6px', margin: '0' }}>
                *This is a mathematical ledger simulation. To lock in these savings, you must sell the selected holdings on your digital exchange before the end of the financial calendar.
              </p>
            </div>
          ) : (
            <div className="inline-harvest-placeholder" style={{ marginTop: '20px', borderTop: '1px dashed rgba(255,255,255,0.15)', paddingTop: '20px', textAlign: 'center', padding: '16px', borderRadius: '12px', background: 'rgba(0,0,0,0.15)', border: '1px solid rgba(255,255,255,0.02)' }}>
              <Info size={24} style={{ color: 'var(--text-muted)', opacity: '0.6', marginBottom: '8px', display: 'block', margin: '0 auto 8px auto' }} />
              <p style={{ color: 'var(--text-muted)', fontSize: '12px', margin: '0', lineHeight: '1.5' }}>
                Select harvestable loss assets below to automatically execute and preview your simulated tax harvest.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* SVG Interactive Dashboard Chart */}
      <div className="charts-grid-row">
        <div className="chart-header">
          <h3>Simulation Analytics — Pre vs. Post harvesting gains</h3>
          <div className="chart-legends">
            <div className="legend-item">
              <span className="legend-color pre"></span>
              <span>Pre-Harvest</span>
            </div>
            <div className="legend-item">
              <span className="legend-color post"></span>
              <span>Post-Harvest</span>
            </div>
          </div>
        </div>

        {/* Beautiful custom responsive layout SVG simulation using CSS bars */}
        <div className="chart-wrapper">
          {/* STCG Bar */}
          <div className="chart-bar-group">
            <div className="bar-dual-container">
              <div 
                className={`chart-bar pre ${preHarvest.stcg.net < 0 ? 'negative' : ''}`}
                style={{ height: `${Math.min(100, Math.max(10, (Math.abs(preHarvest.stcg.net) / 80000) * 100))}%` }}
              >
                <div className="chart-bar-tooltip">Pre-STCG: {formatCurrency(preHarvest.stcg.net)}</div>
              </div>
              <div 
                className={`chart-bar post ${postHarvest.stcg.net < 0 ? 'negative' : ''}`}
                style={{ height: `${Math.min(100, Math.max(10, (Math.abs(postHarvest.stcg.net) / 80000) * 100))}%` }}
              >
                <div className="chart-bar-tooltip">Post-STCG: {formatCurrency(postHarvest.stcg.net)}</div>
              </div>
            </div>
            <span className="chart-bar-label">Short-Term Net</span>
          </div>

          {/* LTCG Bar */}
          <div className="chart-bar-group">
            <div className="bar-dual-container">
              <div 
                className={`chart-bar pre ${preHarvest.ltcg.net < 0 ? 'negative' : ''}`}
                style={{ height: `${Math.min(100, Math.max(10, (Math.abs(preHarvest.ltcg.net) / 80000) * 100))}%` }}
              >
                <div className="chart-bar-tooltip">Pre-LTCG: {formatCurrency(preHarvest.ltcg.net)}</div>
              </div>
              <div 
                className={`chart-bar post ${postHarvest.ltcg.net < 0 ? 'negative' : ''}`}
                style={{ height: `${Math.min(100, Math.max(10, (Math.abs(postHarvest.ltcg.net) / 80000) * 100))}%` }}
              >
                <div className="chart-bar-tooltip">Post-LTCG: {formatCurrency(postHarvest.ltcg.net)}</div>
              </div>
            </div>
            <span className="chart-bar-label">Long-Term Net</span>
          </div>

          {/* Realised Total Bar */}
          <div className="chart-bar-group">
            <div className="bar-dual-container">
              <div 
                className={`chart-bar pre ${preHarvest.realised < 0 ? 'negative' : ''}`}
                style={{ height: `${Math.min(100, Math.max(10, (Math.abs(preHarvest.realised) / 80000) * 100))}%` }}
              >
                <div className="chart-bar-tooltip">Pre-Realised: {formatCurrency(preHarvest.realised)}</div>
              </div>
              <div 
                className={`chart-bar post ${postHarvest.realised < 0 ? 'negative' : ''}`}
                style={{ height: `${Math.min(100, Math.max(10, (Math.abs(postHarvest.realised) / 80000) * 100))}%` }}
              >
                <div className="chart-bar-tooltip">Post-Realised: {formatCurrency(postHarvest.realised)}</div>
              </div>
            </div>
            <span className="chart-bar-label">Realised Total</span>
          </div>
        </div>
      </div>

      {/* Holdings Interactive Table Section */}
      <section className="holdings-section">
        <div className="section-title-row">
          <h2>
            {portfolioMode === 'baseline' ? 'Baseline Ledger (API Default)' : 'Simulated High-Impact Portfolio'} 
            <span>Showing {visibleHoldings.length} of {filteredAndSortedHoldings.length} assets</span>
          </h2>
        </div>

        {/* Search, Filter, Sort Actions */}
        <div className="table-controls-row">
          <div className="search-input-wrapper">
            <Search size={16} />
            <input 
              type="text" 
              placeholder="Search by coin symbol or name..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="search-input"
            />
          </div>

          <div className="filter-tabs">
            <button 
              className={`filter-tab ${activeFilter === 'all' ? 'active' : ''}`}
              onClick={() => setActiveFilter('all')}
            >
              All
            </button>
            <button 
              className={`filter-tab ${activeFilter === 'losses' ? 'active' : ''}`}
              onClick={() => setActiveFilter('losses')}
            >
              Losses (Harvestable)
            </button>
            <button 
              className={`filter-tab ${activeFilter === 'profits' ? 'active' : ''}`}
              onClick={() => setActiveFilter('profits')}
            >
              Profits
            </button>
            <button 
              className={`filter-tab ${activeFilter === 'stcg' ? 'active' : ''}`}
              onClick={() => setActiveFilter('stcg')}
            >
              STCG
            </button>
            <button 
              className={`filter-tab ${activeFilter === 'ltcg' ? 'active' : ''}`}
              onClick={() => setActiveFilter('ltcg')}
            >
              LTCG
            </button>
          </div>
        </div>

        {/* Responsive Table */}
        <div className="table-responsive">
          <table className="holdings-table">
            <thead>
              <tr>
                <th style={{ width: '48px' }}>
                  <div 
                    className={`custom-checkbox ${isAllVisibleSelected ? 'checked' : ''}`}
                    onClick={handleToggleSelectAllVisible}
                    title="Select / Deselect all visible rows"
                  >
                    {isAllVisibleSelected && <Check size={12} strokeWidth={3} />}
                  </div>
                </th>
                <th style={{ cursor: 'pointer' }} onClick={() => requestSort('asset')}>
                  Asset {sortConfig.key === 'asset' && (sortConfig.direction === 'asc' ? <ChevronUp size={12} style={{ display: 'inline' }} /> : <ChevronDown size={12} style={{ display: 'inline' }} />)}
                </th>
                <th style={{ cursor: 'pointer' }} onClick={() => requestSort('holdings')}>
                  Holdings Avg Buy Price {sortConfig.key === 'holdings' && (sortConfig.direction === 'asc' ? <ChevronUp size={12} style={{ display: 'inline' }} /> : <ChevronDown size={12} style={{ display: 'inline' }} />)}
                </th>
                <th style={{ cursor: 'pointer' }} onClick={() => requestSort('price')}>
                  Current Price {sortConfig.key === 'price' && (sortConfig.direction === 'asc' ? <ChevronUp size={12} style={{ display: 'inline' }} /> : <ChevronDown size={12} style={{ display: 'inline' }} />)}
                </th>
                <th style={{ cursor: 'pointer' }} onClick={() => requestSort('stcg')}>
                  Short-Term Gain {sortConfig.key === 'stcg' && (sortConfig.direction === 'asc' ? <ChevronUp size={12} style={{ display: 'inline' }} /> : <ChevronDown size={12} style={{ display: 'inline' }} />)}
                </th>
                <th style={{ cursor: 'pointer' }} onClick={() => requestSort('ltcg')}>
                  Long-Term Gain {sortConfig.key === 'ltcg' && (sortConfig.direction === 'asc' ? <ChevronUp size={12} style={{ display: 'inline' }} /> : <ChevronDown size={12} style={{ display: 'inline' }} />)}
                </th>
                <th>Amount to Sell</th>
              </tr>
            </thead>
            <tbody>
              {visibleHoldings.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '40px 16px', color: 'var(--text-muted)' }}>
                    No matching holdings found for the selected criteria.
                  </td>
                </tr>
              ) : (
                visibleHoldings.map((holding) => {
                  const isChecked = selectedIndices.has(holding.originalIndex);
                  
                  return (
                    <tr 
                      key={holding.originalIndex}
                      className={isChecked ? 'selected-row' : ''}
                    >
                      <td>
                        <div 
                          className={`custom-checkbox ${isChecked ? 'checked' : ''}`}
                          onClick={() => handleToggleRow(holding.originalIndex)}
                        >
                          {isChecked && <Check size={12} strokeWidth={3} />}
                        </div>
                      </td>
                      <td>
                        <div className="coin-cell">
                          <img src={holding.logo} alt={holding.coin} className="coin-logo" />
                          <div className="coin-details">
                            <span className="coin-symbol">{holding.coin}</span>
                            <span className="coin-name" title={holding.coinName}>{holding.coinName}</span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="avg-buy-cell">
                          <span style={{ fontWeight: '600' }}>{formatCoinAmount(holding.totalHolding)}</span>
                          <span className="sub-value">Avg buy: {formatCurrency(holding.averageBuyPrice)}</span>
                        </div>
                      </td>
                      <td>
                        <span style={{ fontWeight: '600' }}>{formatCurrency(holding.currentPrice)}</span>
                      </td>
                      <td>
                        <div className="gain-container">
                          <span className={`gain-value ${holding.stcg.gain > 0 ? 'positive' : holding.stcg.gain < 0 ? 'negative harvestable-glow' : ''}`}>
                            {holding.stcg.gain > 0 ? '+' : ''}{formatCurrency(holding.stcg.gain)}
                          </span>
                          <span className="sub-value">Bal: {formatCoinAmount(holding.stcg.balance)}</span>
                        </div>
                      </td>
                      <td>
                        <div className="gain-container">
                          <span className={`gain-value ${holding.ltcg.gain > 0 ? 'positive' : holding.ltcg.gain < 0 ? 'negative harvestable-glow' : ''}`}>
                            {holding.ltcg.gain > 0 ? '+' : ''}{formatCurrency(holding.ltcg.gain)}
                          </span>
                          <span className="sub-value">Bal: {formatCoinAmount(holding.ltcg.balance)}</span>
                        </div>
                      </td>
                      <td>
                        <span className={`amount-to-sell ${isChecked ? 'active' : 'muted'}`}>
                          {isChecked ? formatCoinAmount(holding.totalHolding) : '0.00'}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* View All Toggle Footer */}
        {filteredAndSortedHoldings.length > 4 && (
          <div className="table-footer">
            <button 
              className="btn-toggle-view"
              onClick={() => setViewAll(!viewAll)}
            >
              {viewAll ? 'View Less (Compact)' : `View All Holdings (${filteredAndSortedHoldings.length})`}
            </button>
          </div>
        )}
      </section>

      {/* Wash Sale Disclaimer */}
      <section className="disclaimer-banner">
        <AlertTriangle size={18} />
        <div className="disclaimer-content">
          <h4>IRS Wash-Sale & India VDA Rules Warning</h4>
          <p>
            Tax-loss harvesting requires careful planning. Selling digital assets at a loss to claim tax benefits is subject to standard rules. In many regions, buying the identical token within 30 days before or after the sale (the Wash-Sale rule) will disallow the tax loss. In India, cryptocurrency (VDA) losses cannot be set off against other VDA profits. Please consult with a certified tax expert before executing any transactions.
          </p>
        </div>
      </section>

      {/* Simulation execution is fully automatic on selection and displayed in the right card panel above */}
    </div>
  );
}

export default App;


export default function SkeletonLoader() {
  return (
    <div className="skeleton-container">
      {/* Cards Grid Skeleton */}
      <div className="dashboard-grid">
        {/* Left Card Skeleton */}
        <div className="gain-card pre-harvest skeleton-card">
          <div className="skeleton-line title"></div>
          <div className="skeleton-gains-row">
            <div className="skeleton-column">
              <div className="skeleton-line label"></div>
              <div className="skeleton-line value"></div>
              <div className="skeleton-line subtext"></div>
            </div>
            <div className="skeleton-column">
              <div className="skeleton-line label"></div>
              <div className="skeleton-line value"></div>
              <div className="skeleton-line subtext"></div>
            </div>
          </div>
          <hr className="divider-skeleton" />
          <div className="skeleton-total">
            <div className="skeleton-line label-lg"></div>
            <div className="skeleton-line value-lg"></div>
          </div>
        </div>

        {/* Right Card Skeleton */}
        <div className="gain-card post-harvest skeleton-card">
          <div className="skeleton-line title"></div>
          <div className="skeleton-gains-row">
            <div className="skeleton-column">
              <div className="skeleton-line label"></div>
              <div className="skeleton-line value"></div>
              <div className="skeleton-line subtext"></div>
            </div>
            <div className="skeleton-column">
              <div className="skeleton-line label"></div>
              <div className="skeleton-line value"></div>
              <div className="skeleton-line subtext"></div>
            </div>
          </div>
          <hr className="divider-skeleton" />
          <div className="skeleton-total">
            <div className="skeleton-line label-lg"></div>
            <div className="skeleton-line value-lg"></div>
          </div>
        </div>
      </div>

      {/* Table Skeleton */}
      <div className="holdings-section skeleton-table-section">
        <div className="skeleton-header-actions">
          <div className="skeleton-search-bar"></div>
          <div className="skeleton-filters">
            <div className="skeleton-filter-tab"></div>
            <div className="skeleton-filter-tab"></div>
            <div className="skeleton-filter-tab"></div>
          </div>
        </div>

        <div className="table-responsive">
          <table className="holdings-table">
            <thead>
              <tr>
                <th style={{ width: '40px' }}><div className="skeleton-checkbox"></div></th>
                <th>Asset</th>
                <th>Avg Buy Price</th>
                <th>Current Price</th>
                <th>Short-Term Gain</th>
                <th>Long-Term Gain</th>
                <th>Amount to Sell</th>
              </tr>
            </thead>
            <tbody>
              {[...Array(6)].map((_, i) => (
                <tr key={i} className="skeleton-row">
                  <td><div className="skeleton-checkbox"></div></td>
                  <td className="coin-cell">
                    <div className="skeleton-circle"></div>
                    <div className="skeleton-coin-meta">
                      <div className="skeleton-line coin-sym"></div>
                      <div className="skeleton-line coin-name"></div>
                    </div>
                  </td>
                  <td>
                    <div className="skeleton-line cell-val"></div>
                    <div className="skeleton-line cell-sub"></div>
                  </td>
                  <td><div className="skeleton-line cell-val-sm"></div></td>
                  <td>
                    <div className="skeleton-line cell-val"></div>
                    <div className="skeleton-line cell-sub"></div>
                  </td>
                  <td>
                    <div className="skeleton-line cell-val"></div>
                    <div className="skeleton-line cell-sub"></div>
                  </td>
                  <td><div className="skeleton-line cell-val-sm"></div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

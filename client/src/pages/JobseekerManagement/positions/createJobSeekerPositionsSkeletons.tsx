export function createJobSeekerPositionsSkeletons() {
  // Skeleton Loading Components
  const SkeletonFilterPanel = () => (
    <div className="jsp-skeleton-filter-panel">
      <div className="jsp-skeleton-filter-row">
        <div className="jsp-skeleton-filter-group">
          <div className="jsp-skeleton-filter-label skeleton-text"></div>
          <div className="jsp-skeleton-filter-input skeleton-text"></div>
        </div>
        <div className="jsp-skeleton-filter-group">
          <div className="jsp-skeleton-filter-label skeleton-text"></div>
          <div className="jsp-skeleton-filter-input skeleton-text"></div>
        </div>
        <div className="jsp-skeleton-filter-group">
          <div className="jsp-skeleton-filter-label skeleton-text"></div>
          <div className="jsp-skeleton-filter-input skeleton-text"></div>
        </div>
        <div className="jsp-filter-actions">
          <div className="jsp-skeleton-filter-button skeleton-button"></div>
        </div>
      </div>
    </div>
  );

  const SkeletonTabs = () => (
    <div className="jsp-skeleton-tabs">
      {[1, 2, 3, 4].map((index) => (
        <div key={index} className={`jsp-skeleton-tab skeleton-button`}>
          <div className="jsp-skeleton-tab-text skeleton-text"></div>
          <div className="jsp-skeleton-tab-count skeleton-badge"></div>
        </div>
      ))}
    </div>
  );

  const SkeletonCard = () => (
    <div className="jsp-skeleton-card">
      <div className="jsp-skeleton-card-header">
        <div className="jsp-skeleton-card-title-section">
          <div className="jsp-skeleton-card-title skeleton-text"></div>
          <div className="jsp-skeleton-card-code skeleton-text"></div>
        </div>
        <div className="jsp-skeleton-card-status skeleton-badge"></div>
      </div>

      <div className="jsp-skeleton-card-details">
        <div className="jsp-skeleton-detail-row">
          <div className="jsp-skeleton-detail-icon skeleton-icon"></div>
          <div className="jsp-skeleton-detail-text medium skeleton-text"></div>
        </div>
        <div className="jsp-skeleton-detail-row">
          <div className="jsp-skeleton-detail-icon skeleton-icon"></div>
          <div className="jsp-skeleton-detail-text short skeleton-text"></div>
        </div>
        <div className="jsp-skeleton-detail-row">
          <div className="jsp-skeleton-detail-icon skeleton-icon"></div>
          <div className="jsp-skeleton-detail-text long skeleton-text"></div>
        </div>
        <div className="jsp-skeleton-detail-row">
          <div className="jsp-skeleton-detail-icon skeleton-icon"></div>
          <div className="jsp-skeleton-detail-text medium skeleton-text"></div>
        </div>
      </div>

      <div className="jsp-skeleton-card-meta">
        <div className="jsp-skeleton-meta-tags">
          <div className="jsp-skeleton-tag medium skeleton-badge"></div>
          <div className="jsp-skeleton-tag small skeleton-badge"></div>
          <div className="jsp-skeleton-tag large skeleton-badge"></div>
          <div className="jsp-skeleton-tag medium skeleton-badge"></div>
        </div>
      </div>
    </div>
  );

  return { SkeletonFilterPanel, SkeletonTabs, SkeletonCard };
}

// The loading card of the positions and consent lists (moved out of JobSeekerProfile.tsx unchanged, R-9s).

export const SkeletonCard = () => (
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

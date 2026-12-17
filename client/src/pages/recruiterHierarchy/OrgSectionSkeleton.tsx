import React from "react";

// Component for skeleton loading of org sections
export const OrgSectionSkeleton = React.memo(function OrgSectionSkeleton() {
  return (
    <div className="person-card skeleton">
      <div className="card-content">
        <div className="avatar skeleton-avatar"></div>
        <div className="info skeleton-info">
          <div className="name skeleton-name skeleton-text"></div>
          <div className="email skeleton-email skeleton-text"></div>
          <div className="card-footer">
            <div className="role-badge skeleton-badge skeleton-text"></div>
            <div className="member-info skeleton-member skeleton-text"></div>
          </div>
        </div>
      </div>
    </div>
  );
});

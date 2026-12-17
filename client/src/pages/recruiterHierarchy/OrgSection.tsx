import React from "react";
import type { AllAuthUserListItem } from "../../types/auth";
import { NestedReportsSection } from "./NestedReportsSection";
import { PersonCard } from "./PersonCard";

// Main organization section component
export const OrgSection = React.memo(function OrgSection({
  manager,
  reports,
  isExpanded,
  onToggle,
  currentUserId,
  currentRecruiterRef,
  managersToReports,
  expandedSections,
  toggleSection,
  animationDelay = 0,
}: {
  manager: AllAuthUserListItem;
  reports: AllAuthUserListItem[];
  isExpanded: boolean;
  onToggle: () => void;
  currentUserId: string | null;
  currentRecruiterRef: React.RefObject<HTMLDivElement>;
  managersToReports: Record<string, AllAuthUserListItem[]>;
  expandedSections: Set<string>;
  toggleSection: (id: string) => void;
  animationDelay?: number;
}) {
  const isCurrentUser = currentUserId === manager.id;
  const hasReports = reports.length > 0;

  return (
    <div
      className="org-section"
      style={{ animationDelay: `${animationDelay}s` }}
    >
      {/* Manager Card */}
      <div className="manager-container">
        <PersonCard
          person={manager}
          currentUserId={currentUserId}
          memberCount={hasReports ? reports.length : 0}
          isExpanded={isExpanded}
          onToggle={hasReports ? onToggle : undefined}
          ref={isCurrentUser ? currentRecruiterRef : undefined}
          animationDelay={animationDelay}
        />
      </div>

      {/* Reports Grid */}
      {hasReports && isExpanded && (
        <div className="reports-container">
          <div className="reports-grid">
            {reports.map((report, index) => {
              const reportMemberCount =
                managersToReports[report.id]?.length || 0;
              const reportIsExpanded = expandedSections.has(report.id);

              return (
                <div key={report.id} className="report-item">
                  <PersonCard
                    person={report}
                    currentUserId={currentUserId}
                    memberCount={reportMemberCount}
                    isExpanded={reportIsExpanded}
                    onToggle={
                      reportMemberCount > 0
                        ? () => toggleSection(report.id)
                        : undefined
                    }
                    animationDelay={animationDelay + (index + 1) * 0.05}
                  />

                  {/* Nested reports - Recursive rendering */}
                  {reportMemberCount > 0 && reportIsExpanded && (
                    <NestedReportsSection
                      parentId={report.id}
                      parentName={report.name || report.email}
                      managersToReports={managersToReports}
                      expandedSections={expandedSections}
                      toggleSection={toggleSection}
                      currentUserId={currentUserId}
                      animationDelay={animationDelay}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
});

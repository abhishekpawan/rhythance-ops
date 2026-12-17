import React, { useMemo } from "react";
import type { AllAuthUserListItem } from "../../types/auth";
import { PersonCard } from "./PersonCard";

// Recursive nested reports component
export const NestedReportsSection = React.memo(function NestedReportsSection({
  parentId,
  parentName,
  managersToReports,
  expandedSections,
  toggleSection,
  currentUserId,
  animationDelay = 0,
}: {
  parentId: string;
  parentName: string;
  managersToReports: Record<string, AllAuthUserListItem[]>;
  expandedSections: Set<string>;
  toggleSection: (id: string) => void;
  currentUserId: string | null;
  animationDelay?: number;
}) {
  const reports = useMemo(
    () => managersToReports[parentId] || [],
    [managersToReports, parentId]
  );

  return (
    <div className="nested-reports">
      <div className="reportees-header">
        Below are the reportees of {parentName}
      </div>
      <div className="nested-grid">
        {reports.map((nestedReport, nestedIndex) => {
          const nestedMemberCount =
            managersToReports[nestedReport.id]?.length || 0;
          const nestedIsExpanded = expandedSections.has(nestedReport.id);

          return (
            <div key={nestedReport.id} className="nested-report-item">
              <PersonCard
                person={nestedReport}
                currentUserId={currentUserId}
                memberCount={nestedMemberCount}
                isExpanded={nestedIsExpanded}
                onToggle={
                  nestedMemberCount > 0
                    ? () => toggleSection(nestedReport.id)
                    : undefined
                }
                animationDelay={animationDelay + (nestedIndex + 1) * 0.03}
              />

              {/* Recursive nested reports */}
              {nestedMemberCount > 0 && nestedIsExpanded && (
                <NestedReportsSection
                  parentId={nestedReport.id}
                  parentName={nestedReport.name || nestedReport.email}
                  managersToReports={managersToReports}
                  expandedSections={expandedSections}
                  toggleSection={toggleSection}
                  currentUserId={currentUserId}
                  animationDelay={animationDelay + 0.1}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
});

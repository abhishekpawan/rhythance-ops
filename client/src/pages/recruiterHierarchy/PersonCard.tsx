import React, { useMemo } from "react";
import { Crown, ChevronDown, ChevronRight, User } from "lucide-react";
import type { AllAuthUserListItem } from "../../types/auth";

// Person card component with member count and expand functionality
export const PersonCard = React.memo(
  React.forwardRef<
    HTMLDivElement,
    {
      person: AllAuthUserListItem;
      currentUserId: string | null;
      memberCount?: number;
      isExpanded?: boolean;
      onToggle?: () => void;
      animationDelay?: number;
    }
  >(
    (
      {
        person,
        currentUserId,
        memberCount = 0,
        isExpanded = false,
        onToggle,
        animationDelay = 0,
      },
      ref
    ) => {
      const isCurrentUser = currentUserId === person.id;
      const typeClass = (person.userType || "default").toLowerCase();
      const hasMembers = memberCount > 0;
      const isClickable = hasMembers && onToggle;
      const initials = useMemo(
        () =>
          (person.name || person.email || "?")
            .split(" ")
            .map((s) => s.charAt(0).toUpperCase())
            .slice(0, 2)
            .join(""),
        [person.name, person.email]
      );

      const cardClass = `person-card ${typeClass} ${isCurrentUser ? "current-user" : ""} ${isClickable ? "clickable" : ""}`;

      return (
        <div
          ref={ref}
          className={cardClass}
          style={{ animationDelay: `${animationDelay}s` }}
          onClick={isClickable ? onToggle : undefined}
        >
          <div className="card-content">
            <div className="avatar">
              {person.userType === "admin" ? (
                <Crown className="role-icon-avatar" />
              ) : (
                initials
              )}
            </div>

            <div className="info">
              <div className="name">{person.name || person.email}</div>
              <div className="email">{person.email}</div>

              <div className="card-footer">
                <div className="role-badge">
                  {person.userType === "admin" ? (
                    <Crown className="role-icon-small" />
                  ) : (
                    <User className="role-icon-small" />
                  )}
                  <span>{person.userType}</span>
                </div>

                {hasMembers && (
                  <div className="member-info">
                    <span className="member-count">{memberCount}</span>
                    <div className="expand-icon">
                      {isExpanded ? (
                        <ChevronDown className="chevron-icon-small" />
                      ) : (
                        <ChevronRight className="chevron-icon-small" />
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      );
    }
  )
);

import type { ReactNode } from "react";

interface PageHeaderProps {
  /** The page's title: the `h1` of the card. */
  title: ReactNode;
  /** One short line under the card. */
  subtitle?: ReactNode;
  /** The role badges at the right end of the card (any markup: `UserRoleBadges`, or a `user-role-badge` block). */
  badges?: ReactNode;
  /** The page's buttons, right-aligned in the card (step 2 of LAYOUT-2 adds their styles with the first page that uses them). */
  actions?: ReactNode;
  /** The save message the top bar shows today (step 2 adds its styles with the first page that uses it). */
  status?: ReactNode;
}

/**
 * The title card every page opens with: the markup the dashboards, Reports, the recruiter hierarchy, the invite page
 * and the two consent pages wrote by hand (`.dashboard-heading`, `.dashboard-title`, `.dashboard-subtitle`, styled in
 * `styles/pages/Dashboard.css`). The subtitle is a paragraph after the card, as on those pages. The title, subtitle,
 * badges, buttons and message come in as props, already translated; the component adds no text.
 */
export function PageHeader({
  title,
  subtitle,
  badges,
  actions,
  status,
}: PageHeaderProps) {
  return (
    <>
      <div className="dashboard-heading">
        <h1 className="dashboard-title">{title}</h1>
        {badges}
        {actions && <div className="page-header-actions">{actions}</div>}
        {status && <div className="page-header-status">{status}</div>}
      </div>
      {subtitle !== undefined && (
        <p className="dashboard-subtitle">{subtitle}</p>
      )}
    </>
  );
}

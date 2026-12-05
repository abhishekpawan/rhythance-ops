/**
 * "Pay by job" card of the jobseeker dashboard: one row per timesheet (week ending, job, hours paid, gross pay),
 * 10 to a page, newest first. The server sends only those four values; the card is shown only when the
 * `jobseeker_pay_table` flag is on (the dashboard decides) and hides itself when the server says 404.
 */
import { useCallback, useEffect, useState } from "react";
import { AlertCircle, ReceiptText } from "lucide-react";
import { useLanguage } from "../../contexts/language/language-provider";
import {
  getJobseekerPayTable,
  PayTableError,
  type JobseekerPayTableResponse,
} from "../../services/api/jobseekerPayTable";
import { formatCalendarDate } from "../../utils/dateUtils";
import { Pagination, type PaginationLabels } from "../Pagination";
import { EmptyState } from "../EmptyState";
import { formatValue } from "./utils";
import "./JobseekerPayTable.css";

const PAGE_SIZE = 10;
const NO_JOB = "—";

interface JobseekerPayTableProps {
  /** the signed-in user id (the same id the metric cards use) */
  userId: string;
}

export function JobseekerPayTable({ userId }: JobseekerPayTableProps) {
  const { t } = useLanguage();
  const [page, setPage] = useState(1);
  const [data, setData] = useState<JobseekerPayTableResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setFailed(false);
    getJobseekerPayTable(userId, { page, limit: PAGE_SIZE })
      .then((response) => {
        if (!cancelled) setData(response);
      })
      .catch((error) => {
        if (cancelled) return;
        if (error instanceof PayTableError && error.status === 404) {
          setUnavailable(true);
          return;
        }
        console.error("Error fetching jobseeker pay table:", error);
        setFailed(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [userId, page, reload]);

  const retry = useCallback(() => setReload((n) => n + 1), []);

  if (unavailable) return null;

  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const pagination = {
    page,
    limit: PAGE_SIZE,
    total,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
  const p = (key: string) => t(`jobseekerDashboard.payTable.${key}`);
  const labels: PaginationLabels = {
    pageInfo: t("jobseekerDashboard.payTable.pagination.pageInfo", {
      page,
      totalPages,
    }),
    previous: p("pagination.previous"),
    next: p("pagination.next"),
    previousTitle: p("pagination.previousPage"),
    nextTitle: p("pagination.nextPage"),
    goToPage: p("pagination.goToPage"),
  };

  const rows = data?.rows ?? [];
  let body;
  if (failed) {
    body = (
      <div className="pay-table-error" role="alert">
        <AlertCircle size={20} aria-hidden="true" />
        <p className="pay-table-error-text">{p("error.message")}</p>
        <button type="button" className="pay-table-retry" onClick={retry}>
          {p("error.retry")}
        </button>
      </div>
    );
  } else if (!data) {
    body = <p className="pay-table-loading">{p("loading")}</p>;
  } else if (total === 0) {
    body = (
      <EmptyState
        className="pay-table-empty"
        icon={<ReceiptText size={32} aria-hidden="true" />}
        title={p("empty.title")}
        description={p("empty.description")}
      />
    );
  } else {
    body = (
      <>
        <div className="pay-table-scroll">
          <table className="pay-table">
            <caption className="pay-table-caption">{p("caption")}</caption>
            <thead>
              <tr>
                <th scope="col">{p("columns.date")}</th>
                <th scope="col">{p("columns.job")}</th>
                <th scope="col" className="pay-table-number">
                  {p("columns.hours")}
                </th>
                <th scope="col" className="pay-table-number">
                  {p("columns.grossPay")}
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td>{formatCalendarDate(row.weekEndDate)}</td>
                  <td>{row.positionTitle || NO_JOB}</td>
                  <td className="pay-table-number">
                    {formatValue(row.hours, "decimal")}
                  </td>
                  <td className="pay-table-number">
                    {formatValue(row.grossPay, "currency_precise")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination
          position="bottom"
          pagination={pagination}
          labels={labels}
          onPageChange={setPage}
          buttonType="button"
          className="pay-table-pagination"
        />
        <p className="pay-table-footnote">{p("footnote")}</p>
      </>
    );
  }

  return (
    <section
      className="pay-table-card"
      aria-labelledby="pay-table-title"
      aria-busy={loading}
    >
      <h2 id="pay-table-title" className="pay-table-title">
        {p("title")}
      </h2>
      {body}
    </section>
  );
}

// The warnings of the Position Matching confirmation box (inbox 139).
import { AlertCircle } from "lucide-react";

/** An amber warning line inside the confirmation box. */
export function ModalWarning({ text }: { text: string }) {
  return (
    <div
      style={{
        backgroundColor: "rgba(245, 158, 11, 0.1)",
        border: "1px solid #f59e0b",
        borderRadius: "6px",
        padding: "10px 12px",
        marginBottom: "12px",
        color: "#f59e0b",
        fontSize: "0.85rem",
        display: "flex",
        alignItems: "center",
        gap: "8px",
      }}
    >
      <AlertCircle size={16} style={{ flexShrink: 0 }} />
      <span>{text}</span>
    </div>
  );
}

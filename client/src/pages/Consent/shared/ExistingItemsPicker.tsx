import { Search, FileText, Clock, FileCheck } from "lucide-react";

/**
 * A search box over a list of documents (or templates) to choose from: loading text, empty text, the rows with the
 * chosen one marked. Used by the create page (documents and templates) and the template page (documents).
 */
export function ExistingItemsPicker<T extends { id: string }>(props: {
  placeholder: string;
  search: string;
  onSearch: (text: string) => void;
  loading: boolean;
  loadingText: string;
  items: T[];
  emptyText: string;
  selectedId: string | null | undefined;
  onSelect: (item: T) => void;
  title: (item: T) => string;
  detail: (item: T) => string;
}) {
  const {
    detail,
    emptyText,
    items,
    loading,
    loadingText,
    onSearch,
    onSelect,
    placeholder,
    search,
    selectedId,
    title,
  } = props;
  return (
    <div className="existing-documents-section">
      <div className="search-box">
        <Search size={16} className="search-icon" />
        <input
          type="text"
          placeholder={placeholder}
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          className="search-input"
        />
      </div>
      {loading ? (
        <div className="loading-state">{loadingText}</div>
      ) : items.length === 0 ? (
        <div className="empty-state">{emptyText}</div>
      ) : (
        <div className="existing-documents-list">
          {items.map((item) => {
            const isSelected = selectedId === item.id;
            return (
              <div
                key={item.id}
                className={`existing-document-item ${isSelected ? "selected" : ""}`}
                onClick={() => onSelect(item)}
              >
                <div className="document-item-icon">
                  <FileText size={20} />
                </div>
                <div className="document-item-info">
                  <div className="document-item-name">{title(item)}</div>
                  <div className="document-item-date">
                    <Clock size={12} />
                    <span>{detail(item)}</span>
                  </div>
                </div>
                {isSelected && (
                  <div className="selected-indicator">
                    <FileCheck size={20} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

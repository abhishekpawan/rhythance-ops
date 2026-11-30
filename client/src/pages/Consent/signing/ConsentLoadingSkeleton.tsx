export function ConsentLoadingSkeleton() {
  return (
    <>
      <div className="ccp-page">
        {/* Skeleton Header */}
        <header className="ccp-header">
          <div className="ccp-header-content">
            <div className="ccp-logo">
              <div
                className="ccp-skeleton-text"
                style={{ width: "200px", height: "32px" }}
              ></div>
            </div>

            <div className="ccp-header-center">
              <div className="ccp-status-container">
                <div
                  className="ccp-skeleton-icon"
                  style={{ width: "24px", height: "24px" }}
                ></div>
                <div className="ccp-status-text">
                  <div
                    className="ccp-skeleton-text"
                    style={{
                      width: "180px",
                      height: "18px",
                      marginBottom: "4px",
                    }}
                  ></div>
                  <div
                    className="ccp-skeleton-badge"
                    style={{ width: "100px", height: "20px" }}
                  ></div>
                </div>
              </div>
            </div>

            <div className="ccp-header-actions">
              <div className="ccp-toggle-container">
                <div
                  className="ccp-skeleton-text"
                  style={{ width: "80px", height: "36px" }}
                ></div>
                <div
                  className="ccp-skeleton-icon"
                  style={{ width: "36px", height: "36px" }}
                ></div>
              </div>
            </div>
          </div>
        </header>

        {/* Skeleton Main Layout */}
        <div className="ccp-main-layout">
          {/* Skeleton PDF Panel */}
          <div className="ccp-pdf-panel">
            <div className="ccp-pdf-header">
              <div className="ccp-pdf-title">
                <div
                  className="ccp-skeleton-icon"
                  style={{ width: "20px", height: "20px" }}
                ></div>
                <div
                  className="ccp-skeleton-text"
                  style={{ width: "150px", height: "16px" }}
                ></div>
              </div>
              <div className="ccp-pdf-controls">
                <div
                  className="ccp-skeleton-icon"
                  style={{ width: "32px", height: "32px" }}
                ></div>
                <div
                  className="ccp-skeleton-text"
                  style={{ width: "40px", height: "16px" }}
                ></div>
                <div
                  className="ccp-skeleton-icon"
                  style={{ width: "32px", height: "32px" }}
                ></div>
                <div
                  className="ccp-skeleton-icon"
                  style={{ width: "32px", height: "32px" }}
                ></div>
              </div>
            </div>
            <div className="ccp-pdf-viewer">
              <div
                className="ccp-skeleton-text"
                style={{ width: "100%", height: "600px" }}
              ></div>
            </div>
          </div>

          {/* Skeleton Content Panel */}
          <div className="ccp-content-panel">
            {/* Skeleton Document Info */}
            <div className="ccp-document-info">
              <div className="ccp-info-header">
                <div
                  className="ccp-skeleton-icon"
                  style={{ width: "20px", height: "20px" }}
                ></div>
                <div
                  className="ccp-skeleton-text"
                  style={{ width: "120px", height: "18px" }}
                ></div>
              </div>
              <div className="ccp-info-grid">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="ccp-info-item">
                    <div
                      className="ccp-skeleton-text"
                      style={{ width: "80px", height: "12px" }}
                    ></div>
                    <div
                      className="ccp-skeleton-text"
                      style={{ width: "120px", height: "12px" }}
                    ></div>
                  </div>
                ))}
              </div>
            </div>

            {/* Skeleton Form Section */}
            <div className="ccp-form-section">
              <div className="ccp-form-header">
                <div
                  className="ccp-skeleton-text"
                  style={{
                    width: "160px",
                    height: "18px",
                    marginBottom: "8px",
                  }}
                ></div>
                <div
                  className="ccp-skeleton-text"
                  style={{ width: "100%", height: "14px" }}
                ></div>
                <div
                  className="ccp-skeleton-text"
                  style={{ width: "80%", height: "14px" }}
                ></div>
              </div>
              <div className="ccp-consent-form">
                <div className="ccp-form-group">
                  <div
                    className="ccp-skeleton-text"
                    style={{
                      width: "100px",
                      height: "16px",
                      marginBottom: "8px",
                    }}
                  ></div>
                  <div
                    className="ccp-skeleton-text"
                    style={{ width: "100%", height: "44px" }}
                  ></div>
                </div>
                <div className="ccp-form-group">
                  <div
                    style={{
                      display: "flex",
                      gap: "12px",
                      alignItems: "flex-start",
                    }}
                  >
                    <div
                      className="ccp-skeleton-text"
                      style={{ width: "18px", height: "18px", flexShrink: 0 }}
                    ></div>
                    <div
                      className="ccp-skeleton-text"
                      style={{ width: "100%", height: "48px" }}
                    ></div>
                  </div>
                </div>
                <div className="ccp-form-actions">
                  <div
                    className="ccp-skeleton-text"
                    style={{ width: "140px", height: "44px" }}
                  ></div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Skeleton Footer */}
        <footer className="ccp-footer">
          <div
            className="ccp-skeleton-text"
            style={{ width: "300px", height: "12px", margin: "0 auto" }}
          ></div>
        </footer>
      </div>
    </>
  );
}

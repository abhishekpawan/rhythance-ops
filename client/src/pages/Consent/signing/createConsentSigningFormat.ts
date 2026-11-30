export function createConsentSigningFormat() {
  const formatDate = (dateString: string) => {
    try {
      return new Date(dateString).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return dateString;
    }
  };

  // const getStatusIcon = (status: string) => {
  //   switch (status) {
  //     case 'completed':
  //       return <CheckCircle className="ccp-status-icon ccp-status-completed" size={24} />;
  //     case 'pending':
  //       return <Clock className="ccp-status-icon ccp-status-pending" size={24} />;
  //     case 'expired':
  //       return <AlertCircle className="ccp-status-icon ccp-status-expired" size={24} />;
  //     default:
  //       return <Clock className="ccp-status-icon" size={24} />;
  //   }
  // };

  return { formatDate };
}

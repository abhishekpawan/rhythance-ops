import { useState } from "react";
import { ClientData } from "../../../services/api/client";
import type { PaginationInfo } from "../clientPaging";

export function useClientListState() {
  // State management
  const [clients, setClients] = useState<ClientData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  // Filter states
  const [searchTerm, setSearchTerm] = useState("");
  const [companyNameFilter, setCompanyNameFilter] = useState("");
  const [shortCodeFilter, setShortCodeFilter] = useState("");
  const [listNameFilter, setListNameFilter] = useState("");
  const [contactFilter, setContactFilter] = useState("");
  const [emailFilter, setEmailFilter] = useState("");
  const [mobileFilter, setMobileFilter] = useState("");
  const [paymentMethodFilter, setPaymentMethodFilter] = useState("");
  const [paymentCycleFilter, setPaymentCycleFilter] = useState("");

  // Pagination state
  const [pagination, setPagination] = useState<PaginationInfo>({
    page: 1,
    limit: 25,
    total: 0,
    totalFiltered: 0,
    totalPages: 0,
    hasNextPage: false,
    hasPrevPage: false,
  });

  // Delete confirmation state
  const [clientToDelete, setClientToDelete] = useState<ClientData | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // List name options for filter dropdown (fetched from DB)
  const [listNameFilterOptions, setListNameFilterOptions] = useState<string[]>(
    []
  );

  // Edit confirmation state
  const [clientToEdit, setClientToEdit] = useState<ClientData | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  return {
    clients,
    setClients,
    loading,
    setLoading,
    error,
    setError,
    message,
    setMessage,
    searchTerm,
    setSearchTerm,
    companyNameFilter,
    setCompanyNameFilter,
    shortCodeFilter,
    setShortCodeFilter,
    listNameFilter,
    setListNameFilter,
    contactFilter,
    setContactFilter,
    emailFilter,
    setEmailFilter,
    mobileFilter,
    setMobileFilter,
    paymentMethodFilter,
    setPaymentMethodFilter,
    paymentCycleFilter,
    setPaymentCycleFilter,
    pagination,
    setPagination,
    clientToDelete,
    setClientToDelete,
    isDeleteModalOpen,
    setIsDeleteModalOpen,
    isDeleting,
    setIsDeleting,
    deleteError,
    setDeleteError,
    listNameFilterOptions,
    setListNameFilterOptions,
    clientToEdit,
    setClientToEdit,
    isEditModalOpen,
    setIsEditModalOpen,
  };
}

import { useEffect } from "react";
import {
  getDropdownOptions,
  DropdownListType,
} from "../../../services/api/dropdownOptions";
import { toDropdownOptions } from "./clientFormOptions";
import type { useClientCreateState } from "./useClientCreateState";

export function useClientDropdownOptionsLoader(
  ctx: ReturnType<typeof useClientCreateState>
) {
  const {
    setAccountingManagerOptions,
    setAccountingPersonOptions,
    setClientManagerOptions,
    setClientRepresentativeOptions,
    setListNameOptions,
    setSalesPersonOptions,
  } = ctx;
  // Fetch dynamic dropdown options from API
  useEffect(() => {
    const loadOptions = async () => {
      try {
        const all = await getDropdownOptions();
        const byType = (type: DropdownListType) =>
          toDropdownOptions(all.filter((o) => o.listType === type));
        setClientManagerOptions(byType("client_manager"));
        setClientRepresentativeOptions(byType("client_representative"));
        setSalesPersonOptions(byType("salesperson"));
        setAccountingPersonOptions(byType("accounting_person"));
        setAccountingManagerOptions(byType("accounting_manager"));
        setListNameOptions(byType("list_name"));
      } catch (err) {
        console.error("Failed to load dropdown options:", err);
      }
    };
    loadOptions();
  }, [
    setAccountingManagerOptions,
    setAccountingPersonOptions,
    setClientManagerOptions,
    setClientRepresentativeOptions,
    setListNameOptions,
    setSalesPersonOptions,
  ]);

  return {};
}

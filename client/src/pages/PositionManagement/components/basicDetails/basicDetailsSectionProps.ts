import type { DropdownOption } from "../../../../components/CustomDropdown";
import type { PositionClientOption } from "../../hooks/usePositionClients";

export interface BasicDetailsSectionProps {
  clientLoading: boolean;
  clientOptions: DropdownOption[];
  clients: PositionClientOption[];
  isEditDraftMode: boolean;
  isSubcategory: boolean;
  minEndDate: string;
  onClientSelect: (option: DropdownOption | DropdownOption[]) => void;
  onTitleSelect: (option: DropdownOption | DropdownOption[]) => void;
  subcategoryPositionDropdownOptions: DropdownOption[];
  titleOptions: DropdownOption[];
}

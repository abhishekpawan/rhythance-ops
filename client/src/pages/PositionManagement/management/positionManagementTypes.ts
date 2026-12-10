import type { PositionData } from "../../../services/api/position";

export interface ExtendedPositionData extends PositionData {
  [key: string]: unknown;
}

import { ExtendedPositionData } from "./positionManagementTypes";

export function createPositionManagementConvert() {
  const convertToCamelCase = (
    data: Record<string, unknown>
  ): ExtendedPositionData => {
    const converted: Record<string, unknown> = {};

    Object.entries(data).forEach(([key, value]) => {
      const camelKey = key.replace(/_([a-z])/g, (_, letter) =>
        letter.toUpperCase()
      );
      converted[camelKey] = value;
    });

    return converted as ExtendedPositionData;
  };

  return { convertToCamelCase };
}

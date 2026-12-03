import type { Request, Response } from "express";
import { activityLogger } from "../middleware/activityLogger.js";

/** The option as the handler leaves it in `res.locals.dropdownOption` (saved row, or the row as it was for a delete). */
export interface DropdownOptionRow {
  id: string;
  list_type: string;
  name: string;
  display_order: number;
}

type Verb = "added" | "updated" | "deleted";

/**
 * Admin-only trail of dropdown option changes (who added, renamed, re-ordered or deleted which option).
 * Written to recent_activities with category `system`, which the dashboard's Recent Activities card hides.
 * The handler sets `res.locals.dropdownOption` (and, for an update, `res.locals.dropdownBefore`).
 */
export const dropdownOptionActivity = (verb: Verb) =>
  activityLogger({
    onSuccess: (req: Request, res: Response) => {
      const option = res.locals.dropdownOption as DropdownOptionRow | undefined;
      const before = res.locals.dropdownBefore as DropdownOptionRow | undefined;
      const name = option?.name ?? before?.name ?? "unknown";
      const listType = option?.list_type ?? before?.list_type ?? "unknown";
      const renamed = verb === "updated" && before && before.name !== name;
      return {
        actionType: "change_dropdown_option",
        actionVerb: verb,
        primaryEntityType: "dropdown_option",
        primaryEntityId: option?.id ?? req.params.id,
        primaryEntityName: name,
        secondaryEntityType: "dropdown_list",
        secondaryEntityName: listType,
        displayMessage: renamed
          ? `Updated ${listType} option "${before.name}" to "${name}"`
          : `${verb[0].toUpperCase()}${verb.slice(1)} ${listType} option "${name}"`,
        category: "system",
        priority: "low",
        metadata: {
          actorEmail: req.user?.email ?? null,
          listType,
          before: before
            ? { name: before.name, displayOrder: before.display_order }
            : null,
          after:
            verb === "deleted" || !option
              ? null
              : { name: option.name, displayOrder: option.display_order },
        },
      };
    },
  });

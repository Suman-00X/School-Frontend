import { School } from "lucide-react";
import { ACADEMICS_MODULE } from "./academics";
import { ADMIN_MODULES } from "./admin";
import { FINANCE_MODULE } from "./finance";
import { OPERATIONS_MODULES } from "./operations";
import { SELF_SERVICE_MODULES } from "./selfService";
import type { NavModule } from "./types";

/* Navigation: a module is an icon in the left rail; its submodules are the tabs in the header.
   A tab shows when the person holds any of its permissions; a module shows when any tab does.
   Other modules add an entry here (in the file for their area) as they are built. */

export type { NavModule, NavTab, QuickAction } from "./types";
export { tabTarget, tabMatches, activeLocation } from "./match";
export { QUICK_ACTIONS } from "./quickActions";

export const MODULES: NavModule[] = [
  ...SELF_SERVICE_MODULES,
  ACADEMICS_MODULE,
  FINANCE_MODULE,
  ...OPERATIONS_MODULES,
  ...ADMIN_MODULES
];

export const BRAND_ICON = School;

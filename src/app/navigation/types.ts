import type { LucideIcon } from "lucide-react";

export type NavTab = {
  label: string;
  to: string;
  permissions?: string[];
  /* Active only on this exact path (for a tab whose path prefixes its siblings', e.g. /users) */
  end?: boolean;
  /* Extra path prefixes that belong to this tab */
  match?: string[];
  /* Where the tab opens: the first of these the person may see (default: `to`) */
  opens?: { to: string; permission: string }[];
};

export type NavModule = {
  id: string;
  label: string;
  icon: LucideIcon;
  tabs: NavTab[];
};

export type QuickAction = { label: string; to: string; icon: LucideIcon; permissions: string[] };

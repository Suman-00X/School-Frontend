import { useNavigate } from "react-router-dom";
import { CaseSensitive, Moon, Plus, Sun, UserRound } from "lucide-react";
import { useAuth } from "@/common/auth";
import { useTextSize, useTheme } from "@/common/theme/preferences";
import { Menu, MenuItem } from "@/common/ui";
import { QUICK_ACTIONS } from "../navigation";

/* "Quick add": the create actions the person may use. In the shortcut panel on wide screens,
   in the header on narrow ones */
export function QuickAdd({ placement }: { placement: "panel" | "header" }) {
  const { canAny } = useAuth();
  const navigate = useNavigate();
  const actions = QUICK_ACTIONS.filter(a => canAny(...a.permissions));
  if (!actions.length) return null;
  return (
    <Menu
      align={placement === "panel" ? "side" : "right"}
      trigger={(toggle, open) => (
        <button
          className={placement === "panel" ? "shortcut shortcut-primary" : "header-quick-add"}
          onClick={toggle}
          aria-expanded={open}
          aria-haspopup="menu"
          aria-label="Quick add"
          title="Quick add"
        >
          <Plus />
        </button>
      )}
    >
      {close => (
        <>
          <div className="menu-header">Quick add</div>
          {actions.map(a => (
            <MenuItem
              key={a.to}
              icon={<a.icon />}
              onClick={() => {
                close();
                navigate(a.to);
              }}
            >
              {a.label}
            </MenuItem>
          ))}
        </>
      )}
    </Menu>
  );
}

/* The thin panel right of the content (wide screens): quick add, my account, text size, day/night */
export function ShortcutPanel() {
  const navigate = useNavigate();
  const { theme, toggle: toggleTheme } = useTheme();
  const { size, toggle: toggleSize } = useTextSize();
  return (
    <aside className="shortcuts" aria-label="Shortcuts">
      <div className="shortcuts-group">
        <QuickAdd placement="panel" />
        <button className="shortcut" onClick={() => navigate("/me/account")} aria-label="My account" title="My account">
          <UserRound />
        </button>
      </div>
      <div className="shortcuts-group">
        <button
          className={`shortcut${size === "large" ? " on" : ""}`}
          onClick={toggleSize}
          aria-pressed={size === "large"}
          aria-label="Larger text"
          title={size === "large" ? "Normal text size" : "Larger text"}
        >
          <CaseSensitive />
        </button>
        <button
          className="shortcut"
          onClick={toggleTheme}
          aria-label={theme === "dark" ? "Day mode" : "Night mode"}
          title={theme === "dark" ? "Day mode" : "Night mode"}
        >
          {theme === "dark" ? <Sun /> : <Moon />}
        </button>
      </div>
    </aside>
  );
}

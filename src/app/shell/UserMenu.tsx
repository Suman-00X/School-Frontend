import { useNavigate } from "react-router-dom";
import { CaseSensitive, LogOut, Moon, Sun, UserRound } from "lucide-react";
import { useAuth } from "@/common/auth";
import { useTextSize, useTheme } from "@/common/theme/preferences";
import { Avatar, DISCARD_CHANGES, hasUnsavedChanges, Menu, MenuItem, roleLabel, useConfirm } from "@/common/ui";
import { fullName } from "@/common/utils/format";

/* The account menu: my account, text size, day/night, sign out */
export function UserMenu() {
  const { me, session, signOut } = useAuth();
  const confirm = useConfirm();
  const navigate = useNavigate();
  const { theme, toggle } = useTheme();
  const { size, toggle: toggleSize } = useTextSize();
  const name = fullName(me?.account ?? session?.user) || "Account";
  return (
    <Menu
      trigger={(toggleMenu, open) => (
        <button
          className="avatar-button"
          onClick={toggleMenu}
          aria-expanded={open}
          aria-haspopup="menu"
          aria-label="Account menu"
          title={name}
        >
          <Avatar name={name} />
        </button>
      )}
    >
      {close => (
        <>
          <div className="menu-header">
            <div style={{ color: "var(--text)", fontWeight: 600 }}>{name}</div>
            <div>{roleLabel(me?.role ?? session?.user.role)}</div>
            <div>{me?.account.email ?? session?.user.email}</div>
          </div>
          <div className="menu-sep" />
          <MenuItem
            icon={<UserRound />}
            onClick={() => {
              close();
              navigate("/me/account");
            }}
          >
            My account
          </MenuItem>
          {/* The shortcut panel is hidden on narrow screens; its text size and theme switches live here too */}
          <MenuItem icon={<CaseSensitive />} onClick={toggleSize}>
            {size === "large" ? "Normal text size" : "Larger text"}
          </MenuItem>
          <MenuItem icon={theme === "dark" ? <Sun /> : <Moon />} onClick={toggle}>
            {theme === "dark" ? "Day mode" : "Night mode"}
          </MenuItem>
          <div className="menu-sep" />
          <MenuItem
            icon={<LogOut />}
            danger
            onClick={async () => {
              close();
              /* Signing out drops the page's unsaved work too: ask first */
              if (hasUnsavedChanges() && !(await confirm({ ...DISCARD_CHANGES, confirmLabel: "Discard and sign out" })))
                return;
              void signOut();
            }}
          >
            Sign out
          </MenuItem>
        </>
      )}
    </Menu>
  );
}

import type { ReactElement } from "react";
import { MoreHorizontal } from "lucide-react";
import { Button, Menu, MenuItem } from "@/common/ui";

export type RowAction = { key: string; icon: ReactElement; label: string; danger?: boolean; run: () => void };

/* A curriculum row's "more" menu; nothing when the row has no action */
export function RowActionsMenu({ subjectName, items }: { subjectName: string; items: RowAction[] }) {
  if (!items.length) return null;
  return (
    <div className="row-actions">
      <Menu
        trigger={toggle => (
          <Button
            size="sm"
            variant="ghost"
            icon={<MoreHorizontal />}
            onClick={toggle}
            aria-label={`Actions for ${subjectName}`}
            title="More"
          />
        )}
      >
        {close =>
          items.map(i => (
            <MenuItem
              key={i.key}
              icon={i.icon}
              danger={i.danger}
              onClick={() => {
                close();
                i.run();
              }}
            >
              {i.label}
            </MenuItem>
          ))
        }
      </Menu>
    </div>
  );
}

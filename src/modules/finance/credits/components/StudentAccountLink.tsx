import { useNavigate } from "react-router-dom";
import { Wallet } from "lucide-react";
import { useAuth } from "@/common/auth";
import { ButtonLink, MenuItem } from "@/common/ui";
import { OPS_PATHS } from "../../shared/utils/opsPaths";

/* For the student profile (People): a button to the student's finance account (FI-11), or an
   item of a menu (menuItem). Renders nothing for someone who can't read invoices. */
export function StudentAccountLink({
  studentId,
  label = "Fee account",
  size,
  menuItem
}: {
  studentId: string;
  label?: string;
  size?: "sm" | "md";
  menuItem?: boolean;
}) {
  const { can } = useAuth();
  const navigate = useNavigate();
  if (!can("finance.invoices.read") || !studentId) return null;
  if (menuItem)
    return (
      <MenuItem icon={<Wallet />} onClick={() => navigate(OPS_PATHS.student(studentId))}>
        {label}
      </MenuItem>
    );
  return (
    <ButtonLink to={OPS_PATHS.student(studentId)} icon={<Wallet />} size={size}>
      {label}
    </ButtonLink>
  );
}

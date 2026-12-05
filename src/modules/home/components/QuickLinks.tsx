import { Link } from "react-router-dom";
import { UserRound } from "lucide-react";
import { useAuth } from "@/common/auth";
import { Card } from "@/common/ui";
import { QUICK_ACTIONS } from "@/app/navigation";
import "./home.css";

/* The person's top actions (the shell's Quick add, filtered by what they may do: Admit a
   student, Issue a book, Mark staff attendance, Collect a payment…), then their account */
export function QuickLinks() {
  const { canAny } = useAuth();
  const links = [
    ...QUICK_ACTIONS.filter(a => canAny(...a.permissions)),
    { label: "My account", to: "/me/account", icon: UserRound }
  ];
  return (
    <Card title="Quick links">
      <nav className="quick-links" aria-label="Quick links">
        {links.map(l => (
          <Link key={l.to} to={l.to} className="quick-link">
            <l.icon />
            {l.label}
          </Link>
        ))}
      </nav>
    </Card>
  );
}

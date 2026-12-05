import type { ReactNode } from "react";
import { Alert, Badge, Card, DescriptionList, ErrorState, Skeleton } from "@/common/ui";
import { useSignInMethods, type SignInMethods } from "../api/signInMethods";

const FAMILY = ["STUDENT", "PARENT"];

function Method({ on, children }: { on: boolean; children: ReactNode }) {
  return (
    <span className="row" style={{ gap: 8, flexWrap: "nowrap", minWidth: 0 }}>
      <Badge tone={on ? "success" : "neutral"} dot>
        {on ? "Works" : "Off"}
      </Badge>
      <span className="small muted" style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis" }}>
        {children}
      </span>
    </span>
  );
}

/* What each way needs, said for the person themselves (own) or for the office */
function items(m: SignInMethods, own: boolean) {
  const family = FAMILY.includes(m.role);
  const noPassword = own ? "no password yet" : "no password yet: send an invitation or a slip";
  return [
    {
      label: "Email and password",
      value: (
        <Method on={m.methods.emailPassword}>
          {m.email
            ? m.hasPassword
              ? m.email
              : `${m.email} · ${noPassword}`
            : family
              ? "No email (not needed)"
              : "No email"}
        </Method>
      )
    },
    {
      label: "Username and password",
      value: (
        <Method on={m.methods.usernamePassword}>
          {m.username ? <span className="mono">{m.username}</span> : "No username"}
          {m.username && !m.hasPassword && ` · ${noPassword}`}
        </Method>
      )
    },
    {
      label: "Mobile number and code",
      value: (
        <Method on={m.methods.mobileCode}>
          {!family
            ? "For students and parents only"
            : !m.phone
              ? "No mobile number"
              : m.phoneUsableForCode
                ? `${m.phone} · a code by SMS`
                : `${m.phone} is not an Indian mobile number`}
        </Method>
      )
    }
  ];
}

/* AUD-013: the ways an account can sign in (email, username, mobile code), and why a student
   can't when their own sign-in is off. No userId: "How you sign in" for the person signed in. */
export function SignInMethodsCard({
  userId,
  title,
  actions
}: {
  userId?: string;
  title?: string;
  actions?: ReactNode;
}) {
  const own = !userId;
  const q = useSignInMethods(userId);
  const m = q.data;
  let body;
  if (q.error) body = <ErrorState error={q.error} onRetry={() => void q.refetch()} />;
  else if (!m)
    body = (
      <DescriptionList
        columns={1}
        items={["Email and password", "Username and password", "Mobile number and code"].map(label => ({
          label,
          value: <Skeleton width="60%" />
        }))}
      />
    );
  else
    body = (
      <div className="stack-sm">
        {m.studentLogin && !m.studentLogin.allowed && (
          <Alert tone="warning" title={own ? "Your own sign-in is off" : "No own sign-in for this student"}>
            {m.studentLogin.reason ??
              (own ? "Ask the school office." : "The student, their class or the parents' consent turns it off.")}{" "}
            {own
              ? "Your parents follow your school work from their account."
              : "The parents follow the child through their own account."}
          </Alert>
        )}
        <DescriptionList columns={1} items={items(m, own)} />
      </div>
    );
  return (
    <Card title={title ?? (own ? "How you sign in" : "Sign-in methods")} actions={actions}>
      {body}
    </Card>
  );
}

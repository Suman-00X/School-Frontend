import { useEffect, useState } from "react";
import { Card, Spinner } from "@/common/ui";

/* What the server does while a school is onboarded, in order. It answers once, at the end, so
   the list says what is going on and the clock how long it has taken (U8). */
const STEPS = [
  "Create the school's own databases",
  "Set up its tables, settings and modules",
  "Add the first administrator and email the invitation"
];

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

export function OnboardingProgress({ schoolName }: { schoolName: string }) {
  const [started] = useState(() => Date.now());
  const [now, setNow] = useState(started);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const elapsed = Math.max(0, Math.round((now - started) / 1000));
  return (
    <Card
      title={`Onboarding ${schoolName || "the school"}`}
      subtitle="This usually takes one to three minutes. Keep this page open."
    >
      <div className="stack-sm">
        <ol className="onboard-steps">
          {STEPS.map(step => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <div className="row small muted">
          <Spinner label="Onboarding" /> Working… <span className="mono">{clock(elapsed)}</span>
        </div>
      </div>
    </Card>
  );
}

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { KeyRound } from "lucide-react";
import { errorMessage } from "@/common/api";
import { Alert, Button, Card, DescriptionList, Page, PageHeader, TextInput } from "@/common/ui";
import { formatDateTime } from "@/common/utils/format";
import { platformKeys, regenerateRecoveryCodes } from "../api/schools";
import { RecoveryCodes } from "../components/RecoveryCodes";
import { useSystemAdmin } from "../shared/useSystemAdmin";

/* PL-07. The signed-in system admin's own sign-in security: the authenticator app and the
   recovery codes left; new recovery codes need a current code from the app */
export default function SecurityPage() {
  const me = useSystemAdmin();
  const qc = useQueryClient();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [codes, setCodes] = useState<string[] | null>(null);
  const left = me.data?.recoveryCodesLeft;

  const generate = async () => {
    setBusy(true);
    setProblem(null);
    try {
      const res = await regenerateRecoveryCodes(code);
      setCodes(res.data.recoveryCodes);
      setCode("");
      void qc.invalidateQueries({ queryKey: platformKeys.me });
    } catch (err) {
      setProblem(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Page>
      <PageHeader title="Sign-in security" subtitle="Your authenticator app and recovery codes" />
      <div className="stack" style={{ maxWidth: 640 }}>
        <Card title="Authenticator app">
          <DescriptionList
            columns={1}
            items={[
              { label: "Set up", value: formatDateTime(me.data?.twoFactorEnabledAt ?? null) },
              { label: "Recovery codes left", value: left === undefined ? "—" : `${left} of 10` }
            ]}
          />
          <p className="small muted">
            Lost the app? Sign in with a recovery code, or ask another system admin to run the reset from the command
            line.
          </p>
        </Card>
        <Card title="New recovery codes" subtitle="The old codes stop working. The new ones are shown once.">
          {codes ? (
            <div className="stack-sm">
              <Alert tone="success">Save these codes somewhere safe now: each one works once.</Alert>
              <RecoveryCodes codes={codes} />
            </div>
          ) : (
            <form
              className="stack-sm"
              onSubmit={e => {
                e.preventDefault();
                if (code.length === 6) void generate();
              }}
            >
              {left !== undefined && left <= 3 && <Alert tone="warning">Only {left} recovery codes left.</Alert>}
              <TextInput
                label="Code from your authenticator app"
                inputMode="numeric"
                autoComplete="one-time-code"
                className="mono"
                value={code}
                onChange={e => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                error={problem ?? undefined}
              />
              <div>
                <Button
                  type="submit"
                  variant="primary"
                  icon={<KeyRound size={15} />}
                  loading={busy}
                  disabled={code.length !== 6}
                >
                  Make new recovery codes
                </Button>
              </div>
            </form>
          )}
        </Card>
      </div>
    </Page>
  );
}

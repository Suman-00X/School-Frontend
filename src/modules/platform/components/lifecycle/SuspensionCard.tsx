import { useState } from "react";
import { Ban, RotateCcw } from "lucide-react";
import { errorMessage } from "@/common/api";
import { Button, Card, Dialog, Textarea, useConfirm, useToast } from "@/common/ui";
import { useResume, useSuspend, type SchoolDetail } from "../../api/schools";

/* Suspend the school (with a reason) or resume it */
export function SuspensionCard({ school }: { school: SchoolDetail }) {
  const suspend = useSuspend(school.id);
  const resume = useResume(school.id);
  const confirm = useConfirm();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const active = school.status === "ACTIVE";

  const doResume = async () => {
    const ok = await confirm({
      title: `Resume ${school.name}?`,
      message: "Everyone in the school can sign in again (people signed in before the suspension sign in again).",
      confirmLabel: "Resume school",
      tone: "primary"
    });
    if (ok)
      resume.mutate(undefined, { onSuccess: res => toast.success(res.message), onError: err => toast.error(err) });
  };

  return (
    <Card title="Access">
      <div className="stack-sm">
        <p className="muted">
          {active
            ? "Suspend the school to stop everyone signing in, end every session and pause its background work, without losing data."
            : "The school is suspended: nobody can sign in, and its background work waits."}
        </p>
        <div>
          {active ? (
            <Button variant="danger" icon={<Ban size={15} />} onClick={() => setOpen(true)}>
              Suspend school
            </Button>
          ) : (
            <Button
              variant="primary"
              icon={<RotateCcw size={15} />}
              loading={resume.isPending}
              disabled={!!school.deletion}
              title={school.deletion ? "Cancel the deletion first" : undefined}
              onClick={() => void doResume()}
            >
              Resume school
            </Button>
          )}
        </div>
      </div>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={`Suspend ${school.name}?`}
        footerStatus={suspend.error ? errorMessage(suspend.error) : null}
        footer={
          <>
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button
              variant="danger"
              loading={suspend.isPending}
              disabled={!reason.trim()}
              onClick={() =>
                suspend.mutate(reason.trim(), {
                  onSuccess: res => {
                    toast.success(res.message);
                    setOpen(false);
                    setReason("");
                  }
                })
              }
            >
              Suspend school
            </Button>
          </>
        }
      >
        <div className="stack-sm">
          <p>
            Everyone in the school is signed out and told "This school's access is suspended — contact your school
            office." Its records are kept and its background work waits until you resume it.
          </p>
          <Textarea
            label="Reason"
            required
            rows={3}
            maxLength={500}
            value={reason}
            onChange={e => setReason(e.target.value)}
            hint="For the platform's records and the audit trail. The school's users see only the message above."
          />
        </div>
      </Dialog>
    </Card>
  );
}

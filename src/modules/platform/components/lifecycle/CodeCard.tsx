import { useState } from "react";
import { Hash } from "lucide-react";
import { errorMessage } from "@/common/api";
import { Button, Card, Dialog, StatusBadge, TextInput, useToast } from "@/common/ui";
import { useRecode, type SchoolDetail } from "../../api/schools";

/* The school's code and its former codes; changing it (typed confirmation) */
export function CodeCard({ school }: { school: SchoolDetail }) {
  const recode = useRecode(school.id);
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [typed, setTyped] = useState("");
  const next = code.trim().toUpperCase();
  const valid = /^[A-Z0-9-]{2,20}$/.test(next) && next !== school.code;
  const close = () => {
    setOpen(false);
    setCode("");
    setTyped("");
  };

  return (
    <Card
      title="School code"
      actions={
        <Button size="sm" variant="ghost" icon={<Hash size={14} />} onClick={() => setOpen(true)}>
          Change
        </Button>
      }
    >
      <div className="stack-sm">
        <div className="inline-icon">
          <span className="mono">{school.code}</span> <StatusBadge status={school.status} />
        </div>
        {school.formerCodes.length > 0 && (
          <p className="small muted">
            Former codes, still accepted at sign-in: <span className="mono">{school.formerCodes.join(", ")}</span>
          </p>
        )}
      </div>
      <Dialog
        open={open}
        onClose={close}
        title="Change the school code"
        footerStatus={recode.error ? errorMessage(recode.error) : null}
        footer={
          <>
            <Button onClick={close}>Cancel</Button>
            <Button
              variant="primary"
              loading={recode.isPending}
              disabled={!valid || typed.trim().toUpperCase() !== school.code}
              onClick={() =>
                recode.mutate(
                  { code: next, confirmCode: typed.trim() },
                  {
                    onSuccess: res => {
                      toast.success(res.message);
                      close();
                    }
                  }
                )
              }
            >
              Change code
            </Button>
          </>
        }
      >
        <div className="stack-sm">
          <p>
            People sign in and links name the school with the new code. <span className="mono">{school.code}</span>{" "}
            keeps working as a former code and is never given to another school.
          </p>
          <TextInput
            label="New code"
            autoComplete="off"
            spellCheck={false}
            className="mono"
            maxLength={20}
            value={code}
            onChange={e => setCode(e.target.value)}
            error={code && !valid ? "2-20 letters, digits or dashes, different from the current code" : undefined}
          />
          <TextInput
            label={
              <>
                Type the current code, <span className="mono">{school.code}</span>, to confirm
              </>
            }
            autoComplete="off"
            spellCheck={false}
            className="mono"
            value={typed}
            onChange={e => setTyped(e.target.value)}
          />
        </div>
      </Dialog>
    </Card>
  );
}

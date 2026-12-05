import { useRef, useState, type FormEvent } from "react";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { errorMessage, isApiError, sessionStore } from "@/common/api";
import type { LoginResult } from "@/common/auth";
import { Avatar, Badge, Button, TextInput, roleLabel } from "@/common/ui";
import { AuthStatus, type Problem } from "../../shared/components/AuthStatus";
import { formatWait, retryAfterSeconds, useCooldown } from "../../shared/hooks/useCooldown";
import { isChooseAccount, looksLikeIndianMobile, requestOtp, verifyOtp, type AccountChoice } from "../api/sessions";

type Step = "phone" | "code" | "choose";

/* SH-01, "Mobile number" tab (AUD-013): students and parents get a 6-digit code by SMS. The server
   answers the same for unknown numbers, so the code step always follows. When the number is used
   by several accounts the person picks one, and the same code is sent again with it. */
export function MobileSignIn({
  onSignedIn,
  onStepChange
}: {
  onSignedIn: (result: LoginResult) => Promise<void>;
  /* The page title follows the step ("Enter the code", "Choose an account") */
  onStepChange?: (step: Step) => void;
}) {
  const [step, setStepState] = useState<Step>("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [accounts, setAccounts] = useState<AccountChoice[] | null>(null);
  /* Resend waits resendAfterSeconds; a lockout (429) waits as long as the server says */
  const resend = useCooldown();
  const locked = useCooldown();
  const codeRef = useRef<HTMLInputElement>(null);

  const setStep = (next: Step) => {
    setStepState(next);
    onStepChange?.(next);
  };

  const fail = (err: unknown, field: "phone" | "code") => {
    setBusy(null);
    if (!isApiError(err)) return setProblem({ message: errorMessage(err) });
    if (err.status === 429) {
      locked.start(retryAfterSeconds(err));
      return setProblem({ message: err.message });
    }
    if (err.isValidation) {
      const f = err.fieldErrors();
      if (field === "phone") return setPhoneError(f.phone ?? err.message);
      return setCodeError(f.code ?? f.phone ?? err.message);
    }
    if (err.status === 401) {
      setCode("");
      setAccounts(null);
      if (step === "choose") setStep("code");
      codeRef.current?.focus();
      return setCodeError(err.message || "The code is wrong or has expired");
    }
    setProblem({ message: errorMessage(err) });
  };

  const send = async (e?: FormEvent) => {
    e?.preventDefault();
    setProblem(null);
    setPhoneError(null);
    if (!looksLikeIndianMobile(phone)) return setPhoneError("Enter a 10-digit Indian mobile number");
    setBusy("send");
    try {
      const res = await requestOtp(phone.trim());
      resend.start(res.data.resendAfterSeconds);
      const minutes = Math.max(1, Math.round(res.data.expiresInSeconds / 60));
      setNotice(
        `If ${phone.trim()} is registered with a school, a code is on its way by SMS. It works once, for ${minutes} minute${minutes === 1 ? "" : "s"}.`
      );
      setCode("");
      setCodeError(null);
      setBusy(null);
      if (step !== "code") setStep("code");
    } catch (err) {
      fail(err, "phone");
    }
  };

  const verify = async (pick?: AccountChoice) => {
    setProblem(null);
    setCodeError(null);
    const digits = code.replace(/\D/g, "");
    if (digits.length !== 6) return setCodeError("Enter the 6-digit code from the SMS");
    setBusy(pick?.userId ?? "verify");
    try {
      const res = await verifyOtp({
        phone: phone.trim(),
        code: digits,
        ...(pick ? { schoolId: pick.schoolId, userId: pick.userId } : {})
      });
      if (isChooseAccount(res.data)) {
        const last = sessionStore.lastSchoolCode;
        setAccounts(
          [...res.data.accounts].sort((a, b) => Number(b.schoolCode === last) - Number(a.schoolCode === last))
        );
        setStep("choose");
        setBusy(null);
        return;
      }
      sessionStore.rememberSignInMethod("mobile");
      await onSignedIn(res.data);
    } catch (err) {
      fail(err, "code");
    }
  };

  const changeNumber = () => {
    setStep("phone");
    setCode("");
    setCodeError(null);
    setAccounts(null);
    setProblem(null);
    setNotice(null);
  };

  const waitingLock = locked.secondsLeft > 0;

  if (step === "choose" && accounts) {
    const schools = new Set(accounts.map(a => a.schoolId)).size;
    return (
      <>
        <p className="muted">
          {phone.trim()} is used by {accounts.length} accounts{schools > 1 ? ` in ${schools} schools` : ""}. Who is
          signing in?
        </p>
        <div className="school-list" role="list">
          {accounts.map(a => {
            const name = `${a.firstName} ${a.lastName}`.trim();
            return (
              <button
                key={`${a.schoolId}:${a.userId}`}
                type="button"
                role="listitem"
                className="school-option"
                disabled={!!busy}
                aria-busy={busy === a.userId}
                onClick={() => void verify(a)}
              >
                {a.logoUrl ? (
                  <span className="avatar">
                    <img src={a.logoUrl} alt="" />
                  </span>
                ) : (
                  <Avatar name={name} />
                )}
                <span className="school-option-text">
                  <span className="school-option-name">{name}</span>
                  <span className="school-option-meta">
                    {roleLabel(a.role)} · {a.schoolName} <span className="mono">{a.schoolCode}</span>
                  </span>
                </span>
                {a.schoolCode === sessionStore.lastSchoolCode && schools > 1 && <Badge tone="primary">Last used</Badge>}
                <ChevronRight size={16} className="muted" />
              </button>
            );
          })}
        </div>
        <AuthStatus problem={problem} />
        <div>
          <button type="button" className="btn btn-link" onClick={changeNumber}>
            <ArrowLeft size={14} /> Use a different number
          </button>
        </div>
      </>
    );
  }

  if (step === "code")
    return (
      <>
        <form
          className="stack"
          noValidate
          onSubmit={e => {
            e.preventDefault();
            void verify();
          }}
        >
          <TextInput
            ref={codeRef}
            label="Code from the SMS"
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            maxLength={6}
            className="mono"
            placeholder="6 digits"
            value={code}
            error={codeError}
            hint={`Sent to ${phone.trim()}`}
            onChange={e => {
              setCode(e.target.value.replace(/\D/g, "").slice(0, 6));
              setCodeError(null);
            }}
          />
          <Button
            type="submit"
            variant="primary"
            block
            loading={busy === "verify"}
            disabled={waitingLock || code.length !== 6 || (!!busy && busy !== "verify")}
          >
            {waitingLock ? `Try again in ${formatWait(locked.secondsLeft)}` : "Sign in"}
          </Button>
        </form>
        <AuthStatus problem={problem ?? (notice ? { message: notice } : null)} tone={problem ? "danger" : "warning"} />
        <div className="row-between">
          <button type="button" className="btn btn-link" onClick={changeNumber}>
            <ArrowLeft size={14} /> Change number
          </button>
          <Button
            variant="ghost"
            size="sm"
            loading={busy === "send"}
            disabled={resend.secondsLeft > 0 || waitingLock || (!!busy && busy !== "send")}
            onClick={() => void send()}
          >
            {resend.secondsLeft > 0 ? `Resend code in ${formatWait(resend.secondsLeft)}` : "Resend code"}
          </Button>
        </div>
      </>
    );

  return (
    <>
      <form className="stack" onSubmit={e => void send(e)} noValidate>
        <TextInput
          label="Mobile number"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          autoFocus
          maxLength={20}
          placeholder="98765 43210"
          value={phone}
          error={phoneError}
          hint="The number the school has for you"
          onChange={e => {
            setPhone(e.target.value);
            setPhoneError(null);
          }}
        />
        <Button type="submit" variant="primary" block loading={busy === "send"} disabled={waitingLock || !phone.trim()}>
          {waitingLock ? `Try again in ${formatWait(locked.secondsLeft)}` : "Send code"}
        </Button>
      </form>
      <AuthStatus problem={problem} />
    </>
  );
}

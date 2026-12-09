import { useState, type FormEvent } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { errorMessage, isApiError } from "@/common/api";
import { useForm } from "@/common/hooks";
import { Button, PageLoader, PasswordInput, TextInput } from "@/common/ui";
import { AuthLayout } from "@/modules/auth";
import {
  confirmEnrolment,
  platformKeys,
  systemAdminLogin,
  verifySecondFactor,
  type PasswordResult,
  type SignedIn
} from "../api/schools";
import { consoleSession } from "../api/session";
import { RecoveryCodes } from "../components/RecoveryCodes";
import { useSystemAdmin } from "../shared/useSystemAdmin";

/* PL-01. System admins only (the platform's owners): school accounts sign in at /sign-in.
   Two steps: the password, then a code from an authenticator app (or a recovery code). On the
   first sign-in the admin sets the app up here and is shown ten recovery codes, once. The
   session is a cookie the page never sees. */
export default function SystemAdminSignInPage() {
  const me = useSystemAdmin();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from;
  const next = from?.startsWith("/adminConsole") && !from.startsWith("/adminConsole/sign-in") ? from : "/adminConsole";
  const form = useForm({ email: "", password: "" });
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(() => consoleSession.takeEndedMessage());
  const [step, setStep] = useState<PasswordResult | null>(null);
  /* Signed in after enrolment: the recovery codes are shown before going on */
  const [enrolled, setEnrolled] = useState<SignedIn | null>(null);

  if (enrolled?.recoveryCodes)
    return (
      <AuthLayout
        title="Save your recovery codes"
        subtitle="Each one signs you in once if you lose your authenticator app. They are shown only now."
      >
        <div className="stack">
          <RecoveryCodes codes={enrolled.recoveryCodes} />
          <Button
            variant="primary"
            block
            onClick={() => {
              qc.setQueryData(platformKeys.me, enrolled.systemAdmin);
              navigate(next, { replace: true });
            }}
          >
            I have saved them — continue
          </Button>
        </div>
      </AuthLayout>
    );
  if (me.isPending) return <PageLoader />;
  if (me.data) return <Navigate to={next} replace />;

  const fail = (err: unknown) => {
    setBusy(false);
    /* The 5-minute challenge ran out: start again from the password */
    if (isApiError(err) && err.status === 401 && /expired|again/i.test(err.message)) setStep(null);
    setProblem(errorMessage(err));
  };

  const submitPassword = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setProblem(null);
    try {
      const res = await systemAdminLogin({ email: form.values.email.trim(), password: form.values.password });
      form.set("password", "");
      setStep(res.data);
      setBusy(false);
    } catch (err) {
      if (isApiError(err) && err.isValidation) {
        setBusy(false);
        return form.setServerErrors(err);
      }
      if (isApiError(err) && err.status === 401) form.set("password", "");
      fail(err);
    }
  };

  const signedIn = (res: SignedIn) => {
    if (res.recoveryCodes) return setEnrolled(res);
    qc.setQueryData(platformKeys.me, res.systemAdmin);
    navigate(next, { replace: true });
  };

  return (
    <AuthLayout
      title="Admin console"
      subtitle={
        !step
          ? "For the platform's system admins: onboard schools and manage tenants."
          : step.secondFactor === "ENROL"
            ? "Set up an authenticator app: every system admin signs in with one."
            : "Enter the 6-digit code from your authenticator app."
      }
    >
      {!step ? (
        <form className="stack" onSubmit={e => void submitPassword(e)} noValidate>
          <TextInput label="Email" type="email" required autoComplete="username" autoFocus {...form.text("email")} />
          <PasswordInput
            label="Password"
            required
            maxLength={128}
            autoComplete="current-password"
            {...form.text("password")}
          />
          <Problem text={problem} />
          <Button
            type="submit"
            variant="primary"
            block
            loading={busy}
            disabled={!form.values.email.trim() || !form.values.password}
          >
            Continue
          </Button>
        </form>
      ) : step.secondFactor === "ENROL" && step.enrolment ? (
        <EnrolStep
          step={step}
          busy={busy}
          problem={problem}
          onBack={() => setStep(null)}
          onSubmit={async code => {
            setBusy(true);
            setProblem(null);
            try {
              signedIn((await confirmEnrolment({ challenge: step.challenge, code })).data);
            } catch (err) {
              fail(err);
            }
          }}
        />
      ) : (
        <CodeStep
          busy={busy}
          problem={problem}
          onBack={() => setStep(null)}
          onSubmit={async (value, recovery) => {
            setBusy(true);
            setProblem(null);
            try {
              signedIn(
                (
                  await verifySecondFactor({
                    challenge: step.challenge,
                    ...(recovery ? { recoveryCode: value } : { code: value })
                  })
                ).data
              );
            } catch (err) {
              fail(err);
            }
          }}
        />
      )}
    </AuthLayout>
  );
}

function Problem({ text }: { text: string | null }) {
  if (!text) return null;
  return (
    <div className="auth-status auth-status-danger" role="alert">
      {text}
    </div>
  );
}

const sixDigits = (value: string) => value.replace(/\D/g, "").slice(0, 6);

function CodeStep({
  busy,
  problem,
  onBack,
  onSubmit
}: {
  busy: boolean;
  problem: string | null;
  onBack: () => void;
  onSubmit: (value: string, recovery: boolean) => Promise<void>;
}) {
  const [recovery, setRecovery] = useState(false);
  const [value, setValue] = useState("");
  const ready = recovery ? value.trim().length >= 10 : value.length === 6;
  return (
    <form
      className="stack"
      onSubmit={e => {
        e.preventDefault();
        if (ready) void onSubmit(value.trim(), recovery);
      }}
      noValidate
    >
      {recovery ? (
        <TextInput
          key="recovery"
          label="Recovery code"
          autoFocus
          autoComplete="off"
          spellCheck={false}
          className="mono"
          placeholder="xxxxx-xxxxx"
          value={value}
          onChange={e => setValue(e.target.value)}
          hint="Each recovery code works once."
        />
      ) : (
        <TextInput
          key="code"
          label="Authenticator code"
          autoFocus
          inputMode="numeric"
          autoComplete="one-time-code"
          className="mono"
          placeholder="123456"
          value={value}
          onChange={e => setValue(sixDigits(e.target.value))}
        />
      )}
      <Problem text={problem} />
      <Button type="submit" variant="primary" block loading={busy} disabled={!ready}>
        Sign in
      </Button>
      <div className="row" style={{ justifyContent: "space-between" }}>
        <Button variant="ghost" size="sm" onClick={onBack} disabled={busy}>
          Back
        </Button>
        <Button
          variant="ghost"
          size="sm"
          disabled={busy}
          onClick={() => {
            setRecovery(r => !r);
            setValue("");
          }}
        >
          {recovery ? "Use the authenticator app" : "Lost your app? Use a recovery code"}
        </Button>
      </div>
    </form>
  );
}

function EnrolStep({
  step,
  busy,
  problem,
  onBack,
  onSubmit
}: {
  step: PasswordResult;
  busy: boolean;
  problem: string | null;
  onBack: () => void;
  onSubmit: (code: string) => Promise<void>;
}) {
  const [code, setCode] = useState("");
  const enrolment = step.enrolment!;
  const grouped = enrolment.secret.match(/.{1,4}/g)?.join(" ") ?? enrolment.secret;
  return (
    <form
      className="stack"
      onSubmit={e => {
        e.preventDefault();
        if (code.length === 6) void onSubmit(code);
      }}
      noValidate
    >
      <ol className="enrol-steps">
        <li>
          {enrolment.qrCode && (
            <>
              Scan this code with your authenticator app:
              <img
                className="enrol-qr"
                src={enrolment.qrCode}
                width={176}
                height={176}
                alt={`QR code to add ${enrolment.account} to an authenticator app`}
              />
              Or add an account by entering this key (time-based, 6 digits, 30 seconds):
            </>
          )}
          {!enrolment.qrCode &&
            "In your authenticator app, add an account by entering this key (time-based, 6 digits, 30 seconds):"}
          <code className="enrol-secret" aria-label="Secret key">
            {grouped}
          </code>
          <span className="small muted">
            Account {enrolment.account}, issuer {enrolment.issuer}. On a phone, apps that take a link can use{" "}
            <a href={enrolment.otpauthUri}>this setup link</a>.
          </span>
        </li>
        <li>Enter the 6-digit code the app now shows.</li>
      </ol>
      <TextInput
        label="Code from the app"
        autoFocus
        inputMode="numeric"
        autoComplete="one-time-code"
        className="mono"
        placeholder="123456"
        value={code}
        onChange={e => setCode(sixDigits(e.target.value))}
      />
      <Problem text={problem} />
      <Button type="submit" variant="primary" block loading={busy} disabled={code.length !== 6}>
        Finish setting up
      </Button>
      <Button variant="ghost" size="sm" onClick={onBack} disabled={busy}>
        Back
      </Button>
    </form>
  );
}

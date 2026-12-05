import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { endSession, errorMessage, isApiError, sessionStore } from "@/common/api";
import { useAuth } from "@/common/auth";
import { useForm } from "@/common/hooks";
import { Button, PasswordChecklist, PasswordInput, passwordOk, TextInput } from "@/common/ui";
import { AuthLayout } from "../../shared/components/AuthLayout";
import { AuthStatus } from "../../shared/components/AuthStatus";
import { formatWait, retryAfterSeconds, useCooldown } from "../../shared/hooks/useCooldown";
import { firstSignIn, formatSlipCode } from "../api/slips";

/* /first-sign-in (AUD-013): the username and one-time code printed on the slip from the school
   office, and a new password. Signs straight in. Opens whether or not someone is signed in on
   this device (a family sharing a phone): their session is replaced. ?username= fills the name. */
export default function FirstSignInPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [search] = useSearchParams();
  const form = useForm({
    username: search.get("username")?.trim().toLowerCase() ?? "",
    code: "",
    password: "",
    confirm: ""
  });
  const [busy, setBusy] = useState(false);
  const cooldown = useCooldown();
  const { username, code, password, confirm } = form.values;
  const mismatch = confirm.length > 0 && confirm !== password;
  const codeComplete = code.replace(/-/g, "").length === 8;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    form.setFormError(null);
    try {
      const res = await firstSignIn({ username: username.trim().toLowerCase(), code, password });
      if (sessionStore.get()) endSession();
      sessionStore.rememberSignInMethod("email");
      const booting = signIn(res.data);
      navigate("/", { replace: true });
      await booting;
    } catch (err) {
      setBusy(false);
      if (isApiError(err) && err.isValidation) form.setServerErrors(err);
      else if (isApiError(err) && err.status === 422) {
        form.set("code", "");
        form.setFormError(err.message || "The username or code is wrong, or the slip has expired.");
      } else if (isApiError(err) && err.status === 429) {
        cooldown.start(retryAfterSeconds(err));
        form.setFormError(err.message);
      } else form.setFormError(errorMessage(err));
    }
  };

  const waiting = cooldown.secondsLeft > 0;
  return (
    <AuthLayout
      title="First sign-in"
      subtitle="Enter the username and code from the slip the school gave you, then choose your password."
      footer={
        <>
          <Link to="/sign-in">Back to sign in</Link>
          <span className="small muted">Lost the slip or it expired? Ask the school office for a new one.</span>
        </>
      }
    >
      <form className="stack" onSubmit={e => void submit(e)} noValidate>
        <TextInput
          label="Username"
          required
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          autoFocus={!username}
          maxLength={40}
          {...form.text("username")}
        />
        <TextInput
          label="One-time code"
          required
          autoComplete="one-time-code"
          autoCapitalize="characters"
          spellCheck={false}
          autoFocus={!!username}
          className="mono"
          placeholder="XXXX-XXXX"
          maxLength={9}
          value={code}
          error={form.errors.code}
          onChange={e => form.set("code", formatSlipCode(e.target.value))}
        />
        <div className="stack-sm">
          <PasswordInput
            label="New password"
            required
            maxLength={128}
            autoComplete="new-password"
            {...form.text("password")}
          />
          <PasswordChecklist password={password} />
        </div>
        <PasswordInput
          label="Confirm password"
          required
          maxLength={128}
          autoComplete="new-password"
          {...form.text("confirm")}
          error={mismatch ? "The passwords don't match" : form.errors.confirm}
        />
        <Button
          type="submit"
          variant="primary"
          block
          loading={busy}
          disabled={waiting || !username.trim() || !codeComplete || !passwordOk(password) || confirm !== password}
        >
          {waiting ? `Try again in ${formatWait(cooldown.secondsLeft)}` : "Set password and sign in"}
        </Button>
      </form>
      <AuthStatus problem={form.formError ? { message: form.formError } : null} />
    </AuthLayout>
  );
}

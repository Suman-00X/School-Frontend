import { isApiError, type Account } from "@/common/api";
import { useApiMutation, useForm } from "@/common/hooks";
import { Button, Drawer, TextInput, useToast } from "@/common/ui";
import { fullName } from "@/common/utils/format";
import {
  PERSON_TEXT_KEYS,
  PersonFields,
  patchFrom,
  personFromAccount,
  USERNAME_HINT,
  USERNAME_PATTERN,
  validatePerson
} from "@/modules/users/shared";
import { updateAccount } from "../api/accounts";
import { FAMILY_ROLES } from "../utils/roles";

/* Name, email, username, mobile number and the rest of the person fields (ADMIN). Students and
   parents may have no email (AUD-013): theirs, the phone and the username can be cleared. */
export function EditAccountDrawer({
  account,
  open,
  onClose
}: {
  account: Account;
  open: boolean;
  onClose: () => void;
}) {
  const toast = useToast();
  const family = FAMILY_ROLES.includes(account.role);
  const original = { ...personFromAccount(account), username: account.username ?? "" };
  const form = useForm(original);
  const save = useApiMutation(
    (body: Record<string, string | null>) => updateAccount(account.id, body, account.updatedAt),
    {
      invalidate: ["/users", "/auth/sign-in-methods"]
    }
  );
  const emailChanged = form.values.email.trim().toLowerCase() !== (account.email ?? "").toLowerCase();

  const close = () => {
    form.reset(original);
    onClose();
  };

  const submit = async () => {
    const values = { ...form.values, username: form.values.username.trim().toLowerCase() };
    const invalid: Record<string, string> = validatePerson(
      values,
      family ? (account.role === "PARENT" ? "emailOrPhone" : "none") : "email"
    );
    if (values.username && !USERNAME_PATTERN.test(values.username))
      invalid.username = `must be ${USERNAME_HINT}, starting with a letter or digit`;
    /* Cleared with null: the phone and username of anyone, the email of a student or parent */
    const clearable = ["phone", "username", ...(family ? ["email"] : [])];
    const { body, errors } = patchFrom(original, values, [...PERSON_TEXT_KEYS, ...clearable]);
    if (Object.keys(invalid).length || Object.keys(errors).length) {
      form.setErrors({ ...errors, ...invalid });
      return;
    }
    if (!Object.keys(body).length) return close();
    const nulled = Object.fromEntries(
      Object.entries(body).map(([k, v]) => [k, v === "" && clearable.includes(k) ? null : v])
    );
    try {
      const res = await save.mutateAsync(nulled);
      toast.success(res.message);
      onClose();
    } catch (e) {
      form.setServerErrors(e);
      /* 409: the email or username belongs to another account, or (PARENT_PHONE_TAKEN) another parent has the number */
      if (isApiError(e) && e.status === 409 && e.code !== "VERSION_CONFLICT") {
        const field = e.details.find(d => d.field)?.field ?? (/username/i.test(e.message) ? "username" : "email");
        form.setErrors({ [field]: e.message });
      }
    }
  };

  return (
    <Drawer
      open={open}
      onClose={close}
      title={`Edit ${fullName(account)}`}
      subtitle="Personal details and sign-in names on the account"
      footerStatus={form.formError}
      footer={
        <>
          <Button onClick={close}>Cancel</Button>
          <Button variant="primary" loading={save.isPending} onClick={() => void submit()}>
            Save
          </Button>
        </>
      }
    >
      <form
        noValidate
        className="stack"
        onSubmit={e => {
          e.preventDefault();
          void submit();
        }}
      >
        {/* The email warning is the email field's hint (its line is reserved), not a banner that pushes the form down */}
        <PersonFields
          form={form}
          contact={family ? (account.role === "PARENT" ? "emailOrPhone" : "none") : "email"}
          emailHint={emailChanged && account.email ? "Saving a new email signs them out everywhere" : undefined}
        />
        <div className="form-grid">
          <TextInput
            label="Username"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={40}
            className="mono"
            hint={family ? `Signs in with a password, no email needed · ${USERNAME_HINT}` : USERNAME_HINT}
            {...form.text("username")}
          />
        </div>
        <div className="small muted">
          Changing the email signs this person out everywhere, cancels their open links and tells the old address.
          {family && " A student or parent can sign in with a code sent to an Indian mobile number."}
        </div>
      </form>
    </Drawer>
  );
}

import type { NumberGrouping, TimeFormat } from "@/common/utils/format";
import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle2, CircleAlert } from "lucide-react";
import { compact, useDebounce, useForm } from "@/common/hooks";
import {
  Button,
  ButtonLink,
  Card,
  ErrorState,
  Field,
  FormActions,
  Page,
  PageHeader,
  RadioGroup,
  Select,
  SkeletonBlock,
  TextInput,
  Textarea,
  useToast
} from "@/common/ui";
import {
  TIME_FORMATS,
  countryOptions,
  currencyOptions,
  defaultFormats,
  groupingOptions,
  timeZoneOptions
} from "@/modules/administration";
import { checkCode, useModuleCatalogue, useOnboardSchool, type OptionalModuleKey } from "../api/schools";
import { ModuleSwitchboard } from "../components/ModuleSwitchboard";
import type { Onboarded } from "../components/OnboardedBanner";
import { OnboardingProgress } from "../components/OnboardingProgress";

type Values = {
  /* The school */
  name: string;
  code: string;
  studentCount: string;
  contactEmail: string;
  contactPhone: string;
  address: string;
  description: string;
  timezone: string;
  currency: string;
  country: string;
  /* "" until chosen: then the country's usual ones */
  timeFormat: TimeFormat | "";
  numberGrouping: NumberGrouping | "";
  /* Its first administrator */
  firstName: string;
  middleName: string;
  lastName: string;
  email: string;
  phone: string;
};

const INITIAL: Values = {
  name: "",
  code: "",
  studentCount: "",
  contactEmail: "",
  contactPhone: "",
  address: "",
  description: "",
  timezone: "Asia/Kolkata",
  currency: "INR",
  country: "IN",
  timeFormat: "",
  numberGrouping: "",
  firstName: "",
  middleName: "",
  lastName: "",
  email: "",
  phone: ""
};

const REQUIRED: (keyof Values)[] = [
  "name",
  "code",
  "studentCount",
  "contactEmail",
  "contactPhone",
  "address",
  "firstName",
  "lastName",
  "email"
];

const CODE = /^[A-Z0-9-]{2,20}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/* The API's rules for a phone number (common/validation/schemas.js) */
const PHONE = /^[+0-9 ()-]{5,20}$/;

/* Server errors name the nested field ("school.code", "admin.email"); the form's are flat */
const FIELD_MAP: Record<string, string> = Object.fromEntries([
  ...[
    "name",
    "code",
    "studentCount",
    "contactEmail",
    "contactPhone",
    "address",
    "description",
    "timezone",
    "currency",
    "country",
    "timeFormat",
    "numberGrouping"
  ].map(k => [`school.${k}`, k]),
  ...["firstName", "middleName", "lastName", "email", "phone"].map(k => [`admin.${k}`, k])
]);

/* A suggested code from the name: initials of its words ("Green Valley School" -> GVS) */
const suggestCode = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .map(w => w[0])
    .join("")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 10);

/* PL-03. One page: the school, its first administrator and its modules. Creating the
   school's databases takes a minute or two (the steps are shown meanwhile); then the school's
   page opens with the invitation, once (U8). */
export default function OnboardSchoolPage() {
  const catalogue = useModuleCatalogue();
  const onboard = useOnboardSchool();
  const toast = useToast();
  const form = useForm<Values>(INITIAL);
  const { values } = form;
  /* Every add-on module starts switched on; the system admin switches off what the school doesn't buy */
  const [picked, setModules] = useState<string[] | null>(null);
  const modules = picked ?? (catalogue.data ? catalogue.data.filter(m => !m.core).map(m => m.key) : null);
  const [codeTouched, setCodeTouched] = useState(false);
  const navigate = useNavigate();
  const code = useCodeCheck(values.code);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const errors: Record<string, string> = {};
    for (const key of REQUIRED) if (!values[key].trim()) errors[key] = "is required";
    if (values.code.trim() && !CODE.test(values.code.trim())) errors.code = "2-20 letters, digits or dashes";
    if (code.state === "taken") errors.code = "is already taken";
    const students = Number(values.studentCount);
    if (values.studentCount.trim() && !(Number.isInteger(students) && students >= 1 && students <= 1_000_000)) {
      errors.studentCount = "a whole number from 1 to 1,000,000";
    }
    for (const key of ["contactEmail", "email"] as const)
      if (values[key].trim() && !EMAIL.test(values[key].trim())) errors[key] = "is not an email address";
    /* U9: as the API checks them */
    if (values.name.trim() && values.name.trim().length < 2) errors.name = "must be at least 2 characters";
    for (const key of ["contactPhone", "phone"] as const)
      if (values[key].trim() && !PHONE.test(values[key].trim())) errors[key] = "must be a valid phone number";
    if (Object.keys(errors).length) {
      form.setErrors(errors);
      form.setFormError("Please correct the highlighted fields.");
      return;
    }
    form.setFormError(null);
    const v = Object.fromEntries(Object.entries(values).map(([k, x]) => [k, x.trim()])) as Values;
    onboard.mutate(
      {
        school: {
          ...compact({ description: v.description }),
          name: v.name,
          code: v.code,
          studentCount: Number(v.studentCount),
          address: v.address,
          contactEmail: v.contactEmail,
          contactPhone: v.contactPhone,
          timezone: v.timezone,
          currency: v.currency,
          country: v.country,
          ...(v.timeFormat ? { timeFormat: v.timeFormat } : {}),
          ...(v.numberGrouping ? { numberGrouping: v.numberGrouping } : {})
        },
        admin: {
          ...compact({ middleName: v.middleName, phone: v.phone }),
          firstName: v.firstName,
          lastName: v.lastName,
          email: v.email
        },
        modules: (modules ?? []) as OptionalModuleKey[]
      },
      {
        onSuccess: res => {
          toast.success(res.message);
          /* The school's own page, so a reload keeps it; the invitation shows there once */
          const onboarded: Onboarded = { invitation: res.data.invitation, email: v.email.toLowerCase() };
          navigate(`/adminConsole/tenants/${res.data.school.id}`, { state: { onboarded } });
        },
        onError: err => form.setServerErrors(err, FIELD_MAP)
      }
    );
  };

  const busy = onboard.isPending;
  const usual = defaultFormats(values.country);
  const field = (key: keyof Values) => ({ ...form.text(key), disabled: busy });

  return (
    <Page>
      <PageHeader
        title="Onboard a school"
        subtitle="The school gets its own databases. Its administrator is emailed a link to set a password and sign in."
        breadcrumbs={[{ label: "Tenants", to: "/adminConsole" }, { label: "Onboard a school" }]}
      />
      <form className="onboard-layout" onSubmit={submit} noValidate>
        <div className="stack">
          <Card title="School" subtitle="How the school appears on documents, messages and at sign-in">
            <div className="form-grid">
              <TextInput
                label="School name"
                required
                maxLength={150}
                {...field("name")}
                onChange={e => {
                  form.set("name", e.target.value);
                  if (!codeTouched) form.set("code", suggestCode(e.target.value));
                }}
              />
              <TextInput
                label="School code"
                required
                maxLength={20}
                className="mono"
                hint={<CodeHint state={code.state} code={values.code.trim().toUpperCase()} />}
                {...field("code")}
                onChange={e => {
                  setCodeTouched(true);
                  form.set("code", e.target.value.toUpperCase().replace(/\s+/g, ""));
                }}
              />
              <TextInput
                label="Number of students"
                type="number"
                inputMode="numeric"
                required
                min={1}
                max={1000000}
                step={1}
                placeholder="850"
                hint="The students the school is onboarded and charged for."
                {...field("studentCount")}
              />
              <span aria-hidden />
              <TextInput
                label="Contact email"
                type="email"
                required
                maxLength={254}
                placeholder="office@school.edu"
                {...field("contactEmail")}
              />
              <TextInput
                label="Contact phone"
                type="tel"
                required
                placeholder="+91 98765 43210"
                {...field("contactPhone")}
              />
              <Textarea
                label="Address"
                required
                rows={2}
                maxLength={500}
                fieldClassName="span-2"
                {...field("address")}
              />
              <Textarea
                label="Description"
                rows={2}
                maxLength={1000}
                fieldClassName="span-2"
                hint="Optional. A line about the school."
                {...field("description")}
              />
            </div>
          </Card>
          <Card title="Region" subtitle="Dates and money in the school follow these">
            <div className="form-grid form-grid-3">
              <Select label="Time zone" required options={timeZoneOptions(values.timezone)} {...field("timezone")} />
              <Select label="Currency" required options={currencyOptions(values.currency)} {...field("currency")} />
              <Select label="Country" required options={countryOptions(values.country)} {...field("country")} />
              <Field label="Time format" error={form.errors.timeFormat}>
                <RadioGroup
                  aria-label="Time format"
                  options={TIME_FORMATS}
                  value={values.timeFormat || usual.timeFormat}
                  onChange={v => form.set("timeFormat", v)}
                  disabled={busy}
                />
              </Field>
              <Field label="Number grouping" error={form.errors.numberGrouping} className="span-2">
                <RadioGroup
                  aria-label="Number grouping"
                  options={groupingOptions(values.currency)}
                  value={values.numberGrouping || usual.numberGrouping}
                  onChange={v => form.set("numberGrouping", v)}
                  disabled={busy}
                />
              </Field>
            </div>
          </Card>
          <Card title="Administrator" subtitle="The first account of the school. They add everyone else.">
            <div className="form-grid form-grid-3">
              <TextInput label="First name" required maxLength={100} autoComplete="off" {...field("firstName")} />
              <TextInput label="Middle name" maxLength={100} autoComplete="off" {...field("middleName")} />
              <TextInput label="Last name" required maxLength={100} autoComplete="off" {...field("lastName")} />
              <TextInput
                label="Email"
                type="email"
                required
                maxLength={254}
                autoComplete="off"
                hint="They sign in with this email."
                fieldClassName="span-2"
                {...field("email")}
              />
              <TextInput label="Phone" type="tel" placeholder="+91 98765 43210" {...field("phone")} />
            </div>
          </Card>
          <Card
            title="Modules"
            subtitle="The school sees and uses only the modules switched on. You can change this later."
          >
            {catalogue.error ? (
              <ErrorState error={catalogue.error} onRetry={() => void catalogue.refetch()} />
            ) : !catalogue.data || modules === null ? (
              <SkeletonBlock lines={6} />
            ) : (
              <ModuleSwitchboard catalogue={catalogue.data} value={modules} onChange={setModules} disabled={busy} />
            )}
          </Card>
          {/* Beside the button that started it */}
          {busy && <OnboardingProgress schoolName={values.name.trim()} />}
          <FormActions error={busy ? null : form.formError}>
            <ButtonLink to="/adminConsole">Cancel</ButtonLink>
            <Button type="submit" variant="primary" loading={busy} disabled={modules === null}>
              Onboard school
            </Button>
          </FormActions>
        </div>
      </form>
    </Page>
  );
}

type CodeState = "idle" | "checking" | "available" | "taken" | "invalid";

/* Is the code free? Asked once the typing stops */
function useCodeCheck(raw: string) {
  const code = useDebounce(raw.trim().toUpperCase(), 350);
  const [result, setResult] = useState<{ code: string; available: boolean } | null>(null);
  const valid = CODE.test(code);
  useEffect(() => {
    if (!valid) return;
    let live = true;
    checkCode(code)
      .then(r => live && setResult(r))
      .catch(() => live && setResult(null));
    return () => {
      live = false;
    };
  }, [code, valid]);
  const current = raw.trim().toUpperCase();
  let state: CodeState = "idle";
  if (!current) state = "idle";
  else if (!CODE.test(current)) state = "invalid";
  else if (result?.code !== current) state = "checking";
  else state = result.available ? "available" : "taken";
  return { state };
}

function CodeHint({ state, code }: { state: CodeState; code: string }) {
  if (state === "available")
    return (
      <span className="inline-icon code-ok">
        <CheckCircle2 size={13} /> {code} is available
      </span>
    );
  if (state === "taken")
    return (
      <span className="inline-icon code-taken">
        <CircleAlert size={13} /> {code} is already taken
      </span>
    );
  if (state === "invalid") return <>2-20 letters, digits or dashes</>;
  if (state === "checking") return <>Checking…</>;
  return <>Staff use it to sign in and on links. It can be changed later; the old code keeps working.</>;
}

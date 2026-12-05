import type { FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { isApiError } from "@/common/api";
import { useApiMutation, useForm, useSchoolCurrency } from "@/common/hooks";
import { Button, ButtonLink, Card, FormActions, Page, PageHeader, useToast } from "@/common/ui";
import {
  DeactivatedAccountAlert,
  PERSON_KEYS,
  PersonFields,
  emptyPerson,
  nestedFieldMap,
  personPayload,
  validatePerson
} from "@/modules/users/shared";
import { createParent } from "../api/parents";
import { ParentProfileFields } from "../components/ParentProfileFields";
import { PARENT_PROFILE_KEYS, emptyParentProfile, parentProfilePayload, validateParentProfile } from "../utils/profile";

/* PE-04: new parent (account + profile), in the User Management list area. Few fields, so no tabs.
   Linking to a student happens on the student's profile. */
export default function NewParentPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const currency = useSchoolCurrency();
  const person = useForm(emptyPerson());
  const profile = useForm(emptyParentProfile());
  const create = useApiMutation(createParent, { invalidate: ["/users"] });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    /* AUD-013: an email or a mobile number */
    const personErrors = validatePerson(person.values, "emailOrPhone");
    const profileErrors = validateParentProfile(profile.values);
    person.setErrors(personErrors);
    profile.setErrors(profileErrors);
    person.setFormError(null);
    if (Object.keys(personErrors).length || Object.keys(profileErrors).length) return;
    create.mutate(
      { user: personPayload(person.values), profile: parentProfilePayload(profile.values) },
      {
        onSuccess: res => {
          toast.success(res.message);
          navigate(`/users/parents?parent=${res.data.id}`);
        },
        onError: err => {
          /* Another parent has this mobile number (PARENT_PHONE_TAKEN): one number, one parent account */
          if (isApiError(err) && err.status === 409 && err.details.some(d => d.field === "phone")) {
            person.setErrors({ phone: err.message });
            return;
          }
          if (isApiError(err) && err.status === 409 && /email/i.test(err.message)) {
            person.setErrors({ email: err.message });
            return;
          }
          person.setServerErrors(err, nestedFieldMap("user", PERSON_KEYS));
          if (isApiError(err) && err.isValidation)
            profile.setServerErrors(err, nestedFieldMap("profile", PARENT_PROFILE_KEYS));
        }
      }
    );
  };

  return (
    <Page>
      <PageHeader
        title="New parent"
        breadcrumbs={[{ label: "Parents", to: "/users/parents" }, { label: "New parent" }]}
      />
      <form className="stack" onSubmit={submit} noValidate style={{ maxWidth: 820 }}>
        <Card
          title="Personal details"
          subtitle="Creates the parent's account. With an email, send an invitation afterwards; with only a mobile number, they sign in with a code by SMS (or print a slip)."
        >
          <PersonFields form={person} disabled={create.isPending} contact="emailOrPhone" />
        </Card>
        <Card title="Profile">
          <ParentProfileFields form={profile} currency={currency} disabled={create.isPending} />
        </Card>
        <DeactivatedAccountAlert error={create.error} />
        <FormActions error={person.formError}>
          <ButtonLink to="/users/parents">Cancel</ButtonLink>
          <Button type="submit" variant="primary" loading={create.isPending}>
            Create parent
          </Button>
        </FormActions>
      </form>
    </Page>
  );
}

import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { isApiError } from "@/common/api";
import { useAuth } from "@/common/auth";
import { useApiMutation } from "@/common/hooks";
import { Button, Dialog, Field, RadioGroup, Select, TextInput, Textarea, useToast } from "@/common/ui";
import { useTeacherOptions } from "../../classes/api/sections";
import { SETUP_PATHS } from "../../shared/utils/paths";
import { useSubjectOptions } from "../../subjects/api/subjects";
import { addSectionSubject } from "../../section-subjects/api/sectionSubjects";
import { assignTeacher } from "../../teacher-assignments/api/teacherAssignments";
import { addClassSubject, type ClassSubject } from "../api/classSubjects";
import { CURRICULUM_INVALIDATE as INVALIDATE } from "../utils/invalidate";

type Reach = "section" | "class";

/* Give the section a subject, and its teacher if known. A subject its class doesn't have yet can go
   to this section only (optional in the class) or to every section of the class (required). */
export function AddSubjectDialog({
  sectionId,
  classId,
  label,
  className,
  inSection,
  classSubjects,
  canAssign,
  onClose
}: {
  sectionId: string;
  classId: string;
  label: string;
  className: string;
  inSection: string[];
  classSubjects: ClassSubject[];
  canAssign: boolean;
  onClose: () => void;
}) {
  const { can } = useAuth();
  const toast = useToast();
  const school = useSubjectOptions();
  const teachers = useTeacherOptions();
  const [subjectId, setSubjectId] = useState("");
  const [reach, setReach] = useState<Reach>("section");
  const [weekly, setWeekly] = useState("");
  const [teacherId, setTeacherId] = useState("");
  const [description, setDescription] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const addToSection = useApiMutation(addSectionSubject, { invalidate: INVALIDATE });
  const addToClass = useApiMutation(addClassSubject, { invalidate: INVALIDATE });
  const assign = useApiMutation(assignTeacher, { invalidate: INVALIDATE });

  const inClass = new Map(classSubjects.map(c => [c.subjectId, c]));
  /* The school's subjects; someone who can't read them picks from the class's */
  const options = (
    school.allowed
      ? school.subjects.map(s => ({ id: s.id, name: s.subjectName, code: s.subjectCode }))
      : classSubjects.map(c => ({ id: c.subjectId, name: c.subject.subjectName, code: c.subject.subjectCode }))
  )
    .filter(s => !inSection.includes(s.id))
    .map(s => {
      const c = inClass.get(s.id);
      return {
        value: s.id,
        label: s.name,
        description: c ? `${s.code} · ${c.isOptional ? "optional" : "required"} in ${className}` : s.code
      };
    });
  const newToClass = !!subjectId && !inClass.has(subjectId);
  const canReachClass = can("academics.classSubjects.create");
  const subjectsLink = can("academics.subjects.create") ? <Link to={SETUP_PATHS.subjects}>Subjects</Link> : "Subjects";

  const pickSubject = (value: string) => {
    setSubjectId(value);
    setErrors(({ subjectId: _drop, ...rest }) => rest);
    const c = inClass.get(value);
    if (c?.weeklyNoOfClasses && !weekly) setWeekly(String(c.weeklyNoOfClasses));
    /* A new subject follows its default on the Subjects page */
    const s = school.byId.get(value);
    setReach(!c && s && !s.isOptional && canReachClass ? "class" : "section");
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!subjectId) errs.subjectId = "Pick a subject";
    const n = weekly.trim() ? Number(weekly) : null;
    if (n !== null && (!Number.isInteger(n) || n < 1 || n > 50)) errs.weeklyNoOfClasses = "A whole number from 1 to 50";
    setErrors(errs);
    setFormError(null);
    if (Object.keys(errs).length) return;
    const copied = {
      ...(n !== null ? { weeklyNoOfClasses: n } : {}),
      ...(description.trim() ? { description: description.trim() } : {})
    };
    setSaving(true);
    try {
      const res =
        newToClass && reach === "class"
          ? await addToClass.mutateAsync({ classId, subjectId, isOptional: false, ...copied })
          : await addToSection.mutateAsync({ sectionId, subjectId, ...copied });
      let message = res.message;
      if (teacherId) {
        const name = teachers.options.find(o => o.value === teacherId)?.label ?? "The teacher";
        try {
          await assign.mutateAsync({ sectionId, subjectId, teacherId });
          message = `${message}; ${name} teaches it in ${label}`;
        } catch (err) {
          toast.error(
            `Subject added, but ${name} could not be assigned: ${isApiError(err) ? err.message : "please try again"}`
          );
          onClose();
          return;
        }
      }
      toast.success(message);
      onClose();
    } catch (err) {
      if (isApiError(err) && err.isValidation) setErrors(err.fieldErrors());
      else if (isApiError(err) && err.status === 409) setErrors({ subjectId: err.message });
      setFormError(isApiError(err) ? err.message : "Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open
      onClose={onClose}
      title={`Add a subject to ${label}`}
      footerStatus={formError}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" form="section-subject-form" variant="primary" loading={saving}>
            Add subject
          </Button>
        </>
      }
    >
      <form id="section-subject-form" className="stack" onSubmit={e => void submit(e)} noValidate>
        <Select
          label="Subject"
          required
          searchable
          options={options}
          value={subjectId}
          placeholder={
            school.isLoading ? "Loading subjects…" : options.length ? "Pick a subject" : "No subjects left to add"
          }
          hint={<>The school&apos;s subjects. Missing one? Add it on {subjectsLink} first.</>}
          error={errors.subjectId}
          onChange={e => pickSubject(e.target.value)}
        />
        {newToClass && canReachClass && (
          <Field label="Give it to">
            <RadioGroup<Reach>
              aria-label="Which sections"
              value={reach}
              onChange={setReach}
              options={[
                {
                  value: "section",
                  label: `Only ${label}`,
                  description: `Optional in ${className}; give it to other sections later`
                },
                {
                  value: "class",
                  label: `Every section of ${className}`,
                  description: "Required: also sections added later; one can be taken off"
                }
              ]}
            />
          </Field>
        )}
        <TextInput
          label="Classes a week"
          type="number"
          inputMode="numeric"
          min={1}
          max={50}
          placeholder="5"
          hint="Optional; the timetable shows it as a target"
          value={weekly}
          error={errors.weeklyNoOfClasses}
          onChange={e => setWeekly(e.target.value)}
        />
        {canAssign && (
          <Select
            label="Teacher"
            searchable
            options={teachers.options}
            value={teacherId}
            placeholder={teachers.isLoading ? "Loading teachers…" : "Pick a teacher"}
            hint={`Optional; who teaches it in ${label}`}
            onChange={e => setTeacherId(e.target.value)}
          />
        )}
        <Textarea
          label="Note"
          rows={2}
          maxLength={1000}
          value={description}
          error={errors.description}
          onChange={e => setDescription(e.target.value)}
        />
      </form>
    </Dialog>
  );
}

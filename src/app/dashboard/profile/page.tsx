import { ActionForm } from "@/components/action-form";
import { Field, PageIntro } from "@/components/ui";
import { requireViewer } from "@/lib/auth";
import { saveProfile } from "../actions";

export default async function ProfilePage() {
  const viewer = await requireViewer();
  return (
    <>
      <PageIntro label="Profile" title="Your details" />
      <div className="narrow">
        <ActionForm action={saveProfile} buttons={[{ label: "Save profile" }]}>
          <Field label="Email"><input value={viewer.email} readOnly /></Field>
          <Field label="Full name" hint="As it should appear on a certificate"><input name="full_name" defaultValue={viewer.full_name} required maxLength={120} autoComplete="name" /></Field>
          <Field label="Phone" hint="Optional"><input name="phone" type="tel" defaultValue={viewer.phone} maxLength={40} autoComplete="tel" /></Field>
          <Field label="City or town" hint="Optional"><input name="city" defaultValue={viewer.city} maxLength={120} /></Field>
        </ActionForm>
      </div>
    </>
  );
}

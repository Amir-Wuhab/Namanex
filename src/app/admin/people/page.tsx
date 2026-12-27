import { ActionForm } from "@/components/action-form";
import { Field, Options, PageIntro } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { day, roleLabel } from "@/lib/labels";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";
import { setRole } from "../actions";

export default async function People() {
  await requireAdmin();
  const { data, error } = await (await createClient()).from("profiles").select("*").order("created_at", { ascending: false }).limit(500);
  if (error) throw new Error("Could not load people");
  return (
    <>
      <PageIntro label="Admin" title="People and roles"><p>Admins can see every application, receipt and enquiry. Give this role only to your team.</p></PageIntro>
      <div className="stack">
        {(data as Profile[]).map((p) => (
          <details className="fold" key={p.id}>
            <summary>{p.full_name || p.email} <span className="badge">{roleLabel[p.role]}</span></summary>
            <div className="narrow">
              <p>{p.email} · joined {day(p.created_at)}</p>
              <ActionForm action={setRole} buttons={[{ label: "Save role" }]}>
                <input type="hidden" name="id" value={p.id} />
                <Field label="Role"><select name="role" defaultValue={p.role}><Options from={roleLabel} /></select></Field>
              </ActionForm>
            </div>
          </details>
        ))}
      </div>
    </>
  );
}

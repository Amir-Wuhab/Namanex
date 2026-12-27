import { ActionForm } from "@/components/action-form";
import { Badge, PageIntro } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { day, enquiryKind } from "@/lib/labels";
import { createClient } from "@/lib/supabase/server";
import type { Enquiry } from "@/lib/types";
import { setEnquiry } from "../actions";

export default async function Enquiries() {
  await requireAdmin();
  const { data, error } = await (await createClient()).from("enquiries").select("*").order("created_at", { ascending: false }).limit(200);
  if (error) throw new Error("Could not load enquiries");
  const list = (data as Enquiry[]).sort((a, b) => Number(a.status === "handled") - Number(b.status === "handled"));
  return (
    <>
      <PageIntro label="Admin" title="Enquiries" />
      {list.length === 0 && <p>No enquiries yet.</p>}
      <div className="stack">
        {list.map((e) => (
          <article className="card" key={e.id}>
            <p><Badge status={e.status} labels={{ new: "New", handled: "Handled" }} /> {enquiryKind[e.kind]} · {day(e.created_at)}</p>
            <h2>{e.name}</h2>
            <p><a className="inline-link" href={`mailto:${e.email}`}>{e.email}</a>{e.organisation && ` · ${e.organisation}`}</p>
            <p className="keep-lines">{e.message}</p>
            <ActionForm action={setEnquiry} buttons={[e.status === "new" ? { label: "Mark as handled", value: "handled", tone: "plain" } : { label: "Mark as new", value: "new", tone: "plain" }]}>
              <input type="hidden" name="id" value={e.id} />
            </ActionForm>
          </article>
        ))}
      </div>
    </>
  );
}

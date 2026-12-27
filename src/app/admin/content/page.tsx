import { ActionForm } from "@/components/action-form";
import { Field, PageIntro } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { saveContent } from "../actions";
import { contentTypes } from "../content-config";

type Item = { id: string; sort: number; published: boolean; consent_confirmed?: boolean } & Record<string, unknown>;

function ItemForm({ type, item }: { type: string; item?: Item }) {
  const config = contentTypes[type];
  const value = (name: string) => (item ? String(item[name] ?? "") : undefined);
  return (
    <ActionForm action={saveContent} resetOnSuccess={!item}
      buttons={item ? [{ label: "Save", value: "save" }, { label: "Delete", value: "delete", tone: "danger" }] : [{ label: `Add ${config.single}`, value: "save" }]}>
      <input type="hidden" name="type" value={type} />
      {item && <input type="hidden" name="id" value={item.id} />}
      {config.fields.map((f) => (
        <Field key={f.name} label={f.label}>
          {f.long ? <textarea name={f.name} rows={4} maxLength={f.max} required={f.required} defaultValue={value(f.name)} />
            : <input name={f.name} maxLength={f.max} required={f.required} defaultValue={value(f.name)} />}
        </Field>
      ))}
      <Field label="Order" hint="Lower numbers come first"><input name="sort" type="number" defaultValue={item?.sort ?? 0} /></Field>
      {config.consent && <label className="check"><input type="checkbox" name="consent_confirmed" defaultChecked={item?.consent_confirmed} /><span>This graduate gave permission to publish their name and story.</span></label>}
      <label className="check"><input type="checkbox" name="published" defaultChecked={item?.published} /><span>Show on the website</span></label>
    </ActionForm>
  );
}

export default async function Content() {
  await requireAdmin();
  const supabase = await createClient();
  const lists = await Promise.all(Object.keys(contentTypes).map(async (type) => {
    const { data, error } = await supabase.from(type).select("*").order("sort");
    if (error) throw new Error(`Could not load ${type}`);
    return { type, items: data as Item[] };
  }));
  return (
    <>
      <PageIntro label="Admin" title="Website content" />
      {lists.map(({ type, items }) => (
        <section className="block" key={type}>
          <h2>{contentTypes[type].label}</h2>
          <div className="stack">
            {items.map((item) => (
              <details className="fold" key={item.id}>
                <summary>{String(item[contentTypes[type].title])} <span className="badge">{item.published ? "Public" : "Hidden"}</span></summary>
                <div className="narrow"><ItemForm type={type} item={item} /></div>
              </details>
            ))}
            <details className="fold"><summary>Add {contentTypes[type].single}</summary><div className="narrow"><ItemForm type={type} /></div></details>
          </div>
        </section>
      ))}
    </>
  );
}

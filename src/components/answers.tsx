import { groupType, internetAccess } from "@/lib/labels";
import type { Application } from "@/lib/types";

export function Answers({ app }: { app: Application }) {
  const rows: [string, string][] = [
    ["Group", groupType[app.group_type] ?? ""], ["Background", app.background], ["Motivation", app.motivation],
    ["Availability", app.availability], ["Internet access", internetAccess[app.internet_access] ?? ""],
    ["Idea", app.idea || "None yet"], ["Fee waiver", app.waiver_requested ? `Requested. ${app.waiver_reason}` : "Not requested"],
  ];
  return <dl className="answers">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd className="keep-lines">{v}</dd></div>)}</dl>;
}

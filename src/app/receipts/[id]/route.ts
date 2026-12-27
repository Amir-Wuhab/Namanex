import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/form";

const types: Record<string, string> = { png: "image/png", jpg: "image/jpeg", webp: "image/webp", pdf: "application/pdf" };

/** Opens a receipt for its owner or an admin. The database rules hide it from everyone else. */
export async function GET(_: Request, ctx: RouteContext<"/receipts/[id]">) {
  const { id } = await ctx.params;
  const missing = () => new Response("Receipt not found", { status: 404 });
  if (!isUuid(id)) return missing();
  const supabase = await createClient();
  const { data: payment } = await supabase.from("payments").select("receipt_path").eq("id", id).single();
  if (!payment) return missing();
  const { data: file } = await supabase.storage.from("receipts").download(payment.receipt_path);
  if (!file) return missing();
  const ext = String(payment.receipt_path).split(".").pop() ?? "";
  return new Response(file, {
    headers: {
      "Content-Type": types[ext] ?? "application/octet-stream",
      "Content-Disposition": `inline; filename="receipt.${ext}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

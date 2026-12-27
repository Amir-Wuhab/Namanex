import "server-only";

/** Sends a plain email through Resend. Returns false when email is not set up or fails, so callers can say so. */
export async function sendEmail(to: string, subject: string, text: string): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from || !to) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to, subject, text }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) console.error(`Email failed with status ${res.status}`);
    return res.ok;
  } catch (error) {
    console.error("Email failed", error);
    return false;
  }
}

export const applicationStatus: Record<string, string> = {
  draft: "Draft", submitted: "Under review", accepted: "Accepted", waitlisted: "Waitlisted", declined: "Not accepted",
};
export const paymentStatus: Record<string, string> = { submitted: "Being checked", confirmed: "Confirmed", rejected: "Not accepted" };
export const cohortStatus: Record<string, string> = {
  draft: "Draft (hidden)", open: "Open for applications", closed: "Closed to applications", running: "Running", completed: "Completed",
};
export const groupType: Record<string, string> = {
  university: "University student", high_school: "High-school graduate", community: "Community member with a business or idea",
};
export const internetAccess: Record<string, string> = {
  reliable: "Reliable most days", sometimes: "Works, but drops sometimes", limited: "Limited or costly",
};
export const enquiryKind: Record<string, string> = {
  contact: "General question", mentor: "Mentor", lecturer: "Guest lecturer", institution: "Partner institution", investor: "Investor interest",
};
export const roleLabel: Record<string, string> = { member: "Member", trainer: "Trainer", admin: "Admin" };

export const birr = (amount: number) => `${amount.toLocaleString("en-US")} ETB`;
export const day = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Addis_Ababa" }).format(new Date(iso));

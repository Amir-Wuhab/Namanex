export type Role = "member" | "trainer" | "admin";
export type CohortStatus = "draft" | "open" | "closed" | "running" | "completed";
export type ApplicationStatus = "draft" | "submitted" | "accepted" | "waitlisted" | "declined";
export type PaymentStatus = "submitted" | "confirmed" | "rejected";

export type OpenCohort = {
  id: string; name: string; schedule: string; starts_on: string | null;
  apply_by: string | null; capacity: number; fee_etb: number;
};
export type Cohort = OpenCohort & { status: CohortStatus };
export type PaymentDetails = {
  cohort_id: string; bank_name: string; account_name: string; account_number: string; instructions: string; qr_image: string;
};
export type Application = {
  id: string; user_id: string; cohort_id: string; status: ApplicationStatus;
  group_type: string; background: string; motivation: string; availability: string;
  internet_access: string; idea: string; waiver_requested: boolean; waiver_reason: string;
  consent: boolean; created_at: string; submitted_at: string | null; decided_at: string | null;
};
export type ApplicationOverview = Application & {
  full_name: string; email: string; phone: string; city: string; cohort_name: string;
  fee_etb: number; fee_waived: boolean; paid_etb: number; receipts_waiting: number;
};
export type Payment = {
  id: string; application_id: string; amount_etb: number; receipt_path: string;
  status: PaymentStatus; review_note: string; submitted_at: string;
};
export type Profile = { id: string; email: string; full_name: string; phone: string; city: string; role: Role; created_at: string };
export type Faq = { id: string; question: string; answer: string };
export type TeamMember = { id: string; name: string; title: string; bio: string };
export type Story = { id: string; name: string; headline: string; body: string };
export type Announcement = { id: string; title: string; body: string };
export type Enquiry = {
  id: string; kind: string; name: string; email: string; organisation: string; message: string; status: "new" | "handled"; created_at: string;
};
export type FormState = { ok?: string; error?: string };

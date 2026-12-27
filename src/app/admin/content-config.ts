/** The public content an admin can edit. Adding a field here adds it to the form and the save action. */
type ContentField = { name: string; label: string; long?: boolean; required?: boolean; max: number };
export const contentTypes: Record<string, { label: string; single: string; title: string; fields: ContentField[]; consent?: boolean }> = {
  announcements: { label: "Announcements", single: "announcement", title: "title", fields: [
    { name: "title", label: "Title", required: true, max: 200 }, { name: "body", label: "Text", long: true, max: 2000 }] },
  faqs: { label: "FAQs", single: "question", title: "question", fields: [
    { name: "question", label: "Question", required: true, max: 300 }, { name: "answer", label: "Answer", long: true, required: true, max: 3000 }] },
  team_members: { label: "Team", single: "team member", title: "name", fields: [
    { name: "name", label: "Name", required: true, max: 120 }, { name: "title", label: "Role", max: 200 }, { name: "bio", label: "Short biography", long: true, max: 2000 }] },
  stories: { label: "Graduate stories", single: "story", title: "name", consent: true, fields: [
    { name: "name", label: "Graduate’s name", required: true, max: 120 }, { name: "headline", label: "Headline", max: 200 }, { name: "body", label: "Story", long: true, max: 6000 }] },
};

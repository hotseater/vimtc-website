/** Render sample emails to the scratch dir for a visual check: npx tsx scripts/preview-email.mts <outdir> */
import { writeFileSync } from "node:fs";
import { applicationConfirmationEmail, submissionEmail, renderHtml, renderPlain } from "../src/lib/mailer";
const out = process.argv[2] ?? ".";
const c = applicationConfirmationEmail({ firstName: "Grace", lastName: "Mensah", email: "grace@example.com", phone: "602-555-0142", programs: "Diploma, Associate", setup: "Online" });
writeFileSync(`${out}/email-confirmation.html`, renderHtml(c));
writeFileSync(`${out}/email-confirmation.txt`, renderPlain(c));
const n = submissionEmail("Set an Appointment Form", { Name: "Grace Mensah", "Email Address": "grace@example.com", "Phone Number": "602-555-0142", "Preferred Date": "2027-01-15", "Preferred Time": "10:00", Comment: "I would like to talk about the Diploma program and whether evening classes are available.\nThank you." }, { senderName: "Grace Mensah", senderEmail: "grace@example.com" });
writeFileSync(`${out}/email-notice.html`, renderHtml(n));
console.log("rendered to", out);

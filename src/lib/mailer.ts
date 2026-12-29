import { Resend } from "resend";
import { assertMailEnv } from "@/lib/env";
import { escapeHtml, renderEmail, renderText, type EmailOptions } from "@/lib/email";
import { CONTACT, SITE_URL } from "@/lib/site";

let cached: Resend | undefined;

function getClient(): Resend {
  assertMailEnv();
  if (!cached) cached = new Resend(process.env.RESEND_API_KEY!);
  return cached;
}

export type Attachment = { filename: string; content: Buffer };

export async function sendMail(opts: { subject: string; html: string; text?: string; replyTo?: string; attachments?: Attachment[] }) {
  const client = getClient();
  const cc = (process.env.MAIL_CC ?? "").split(",").map((a) => a.trim()).filter(Boolean);
  const { error } = await client.emails.send({
    from: process.env.MAIL_FROM!,
    to: [process.env.MAIL_TO!],
    cc: cc.length ? cc : undefined,
    replyTo: opts.replyTo,
    subject: opts.subject,
    html: opts.html,
    text: opts.text,
    attachments: opts.attachments?.map((a) => ({ filename: a.filename, content: a.content })),
  });
  if (error) throw new Error(`Resend error: ${error.name} — ${error.message}`);
}

/** A plain confirmation to the person who submitted a form. Failures are the caller's to swallow: the college's copy is the one that matters. */
export async function sendConfirmation(opts: { to: string; subject: string; html: string; text?: string }) {
  const client = getClient();
  const { error } = await client.emails.send({ from: process.env.MAIL_FROM!, to: [opts.to], replyTo: process.env.MAIL_TO!, subject: opts.subject, html: opts.html, text: opts.text });
  if (error) throw new Error(`Resend error: ${error.name} — ${error.message}`);
}

/** The college's copy of a form submission: every field in a table, in the branded layout. */
export function submissionEmail(formName: string, fields: Record<string, string>, opts: { senderName: string; senderEmail: string; attachments?: string[] }): EmailOptions {
  const rows = Object.entries(fields) as [string, string][];
  const LABELS: Record<string, string> = { "Apply Now Form": "an application", "Set an Appointment Form": "an appointment request", "Contact Us Form": "a contact message", "Send Us a Message Form": "a message", "Request Information Form": "an information request" };
  const what = LABELS[formName] ?? `the ${formName.replace(/ Form$/, "").toLowerCase()} form`;
  const blocks: EmailOptions["blocks"] = [
    { type: "paragraph", html: `<strong>${escapeHtml(opts.senderName || "A visitor")}</strong> sent ${what} through the website. Reply to this email to answer them directly at ${escapeHtml(opts.senderEmail)}.` },
    { type: "table", rows, caption: "Submitted details" },
  ];
  if (opts.attachments?.length) blocks.push({ type: "note", html: `Attached: ${opts.attachments.map(escapeHtml).join(", ")}` });
  const TITLES: Record<string, string> = { "Apply Now Form": "New application received", "Set an Appointment Form": "New appointment request", "Contact Us Form": "New contact message", "Send Us a Message Form": "New message from the website", "Request Information Form": "New information request" };
  return { preheader: `${opts.senderName || "A visitor"} · ${formName}`, kicker: formName, title: TITLES[formName] ?? `New ${formName.replace(/ Form$/, "").toLowerCase()} submission`, blocks, reason: "Sent to the college from the website's form handler. Replies go to the person who submitted the form." };
}

/** Confirmation to an applicant after the enrollment form is received. */
export function applicationConfirmationEmail(a: { firstName: string; lastName?: string; email: string; phone?: string; programs?: string; setup?: string }): EmailOptions {
  const name = a.firstName || "there";
  const which = a.programs ? ` for the <strong>${escapeHtml(a.programs)}</strong> program${a.programs.includes(",") ? "s" : ""}` : "";
  return {
    preheader: `Your application${a.programs ? ` for the ${a.programs} program` : ""} has reached the Office of Admission and Records.`,
    kicker: "Application received",
    title: `Thank you, ${name}. We have your application.`,
    blocks: [
      { type: "paragraph", html: `Your application${which} to Victory International Ministry Training College has been received by the Office of Admission and Records.` },
      { type: "heading", text: "What happens next" },
      { type: "steps", items: ["Admissions reviews your application and the documents listed on the Student Application page.", "If anything is missing, we email you at this address.", "On acceptance you receive registration details and orientation dates for the coming semester."] },
      { type: "heading", text: "Documents to send" },
      { type: "paragraph", html: "Application fee ($50), two passport photos, statement of faith, statement of purpose, pastoral recommendation and an official high-school transcript, to the Office of Admission and Records." },
      { type: "button", label: "See the document list", href: `${SITE_URL}/student-application#documents` },
      { type: "table", caption: "What you told us", rows: [["Name", [a.firstName, a.lastName].filter(Boolean).join(" ")], ["Email", a.email], ["Phone", a.phone ?? ""], ["Program", a.programs ?? ""], ["Preferred format", a.setup ?? ""]] },
      { type: "note", html: `Questions? Reply to this email or call <a href="${CONTACT.phoneHref}" style="color:#2B4C8C">${CONTACT.phone}</a>. Admissions is at ${escapeHtml(CONTACT.email)}.` },
    ],
    reason: "You received this because an application was submitted with this email address on the college's website.",
  };
}

export const renderHtml = renderEmail;
export const renderPlain = renderText;

import nodemailer from "nodemailer";

const HTML_ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

/** Escapes user-supplied text before it goes into an HTML email. */
export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => HTML_ESCAPES[char] ?? char);
}

export class EmailError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "EmailError";
  }
}

let transporter: nodemailer.Transporter | null = null;

/** One reusable connection to the SMTP provider. Works with Brevo, Gmail, or any SMTP service. */
function getTransporter(): nodemailer.Transporter {
  if (!transporter) {
    const host = process.env.SMTP_HOST;
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;
    if (!host || !user || !pass) throw new EmailError("Email is not configured.");

    transporter = nodemailer.createTransport({
      host,
      port: Number(process.env.SMTP_PORT ?? 587),
      secure: false,
      requireTLS: true,
      auth: { user, pass },
    });
  }
  return transporter;
}

/** Sends one email over SMTP. Throws EmailError on failure. Logs no recipient or message content. */
export async function sendEmail(to: string, subject: string, html: string, text: string): Promise<void> {
  const from = process.env.EMAIL_FROM;
  if (!from) throw new EmailError("Email is not configured.");

  try {
    await getTransporter().sendMail({ from, to, subject, html, text });
  } catch (error) {
    console.error("[email] send failed:", error instanceof Error ? error.name : "unknown error");
    throw new EmailError("Could not send email.");
  }
}
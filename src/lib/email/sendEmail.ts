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

/** Removes any email addresses from an error message, so logs never hold recipients. */
function safeReason(error: unknown): string {
  const message = error instanceof Error ? error.message : "unknown error";
  return message.replace(/[^\s@<>]+@[^\s@<>]+/g, "[email]").slice(0, 240);
}

/** Sends one email over SMTP. Logs the reason on failure (with no recipient addresses). */
export async function sendEmail(to: string, subject: string, html: string, text: string): Promise<void> {
  const from = process.env.EMAIL_FROM;
  if (!from) {
    console.error("[email] EMAIL_FROM is not set");
    throw new EmailError("Email is not configured.");
  }

  try {
    await getTransporter().sendMail({ from, to, subject, html, text });
  } catch (error) {
    console.error("[email] SMTP send failed:", safeReason(error));
    throw new EmailError("Could not send email.");
  }
}
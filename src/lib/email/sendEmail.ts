import { createTransport, type Transporter } from "nodemailer";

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

let transporter: Transporter | null = null;
let connectionChecked = false;

function getTransporter(): Transporter {
  if (!transporter) {
    const host = process.env.SMTP_HOST;
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;
    if (!host || !user || !pass) {
      console.error("[email] SMTP_HOST, SMTP_USER or SMTP_PASS is missing");
      throw new EmailError("Email is not configured.");
    }

    transporter = createTransport({
      host,
      port: Number(process.env.SMTP_PORT ?? 587),
      secure: false,
      requireTLS: true,
      auth: { user, pass },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
    });
  }
  return transporter;
}

/** Checks the login details with the mail server once, so a wrong key shows up in the logs immediately. */
async function checkConnection(mailer: Transporter): Promise<void> {
  if (connectionChecked) return;
  await mailer.verify();
  connectionChecked = true;
  console.info("[email] SMTP login accepted");
}

/** Removes email addresses from error text, so logs never hold recipients. */
function safeReason(error: unknown): string {
  const message = error instanceof Error ? error.message : "unknown error";
  return message.replace(/[^\s@<>]+@[^\s@<>]+/g, "[email]").slice(0, 240);
}

/** Sends one email over SMTP. Logs the outcome with no recipient addresses. */
export async function sendEmail(to: string, subject: string, html: string, text: string): Promise<void> {
  const from = process.env.EMAIL_FROM;
  if (!from) {
    console.error("[email] EMAIL_FROM is not set");
    throw new EmailError("Email is not configured.");
  }

  try {
    const mailer = getTransporter();
    await checkConnection(mailer);
    const info = await mailer.sendMail({ from, to, subject, html, text });

    if (info.rejected && info.rejected.length > 0) {
      console.error("[email] server rejected the recipient. Check the address and Brevo's logs.");
      throw new EmailError("Could not send email.");
    }
    console.info("[email] accepted by SMTP, message id", info.messageId?.slice(0, 24));
  } catch (error) {
    if (error instanceof EmailError) throw error;
    const code = (error as { code?: string; responseCode?: number }).code ?? "";
    const response = (error as { responseCode?: number }).responseCode ?? "";
    console.error("[email] SMTP send failed:", code, response, safeReason(error));
    throw new EmailError("Could not send email.");
  }
}
// Lazy-load nodemailer so the app can build/run without the package installed
// If SMTP env vars are not set or nodemailer is missing, we no-op gracefully.

type Transporter = {
  sendMail: (opts: Record<string, unknown>) => Promise<unknown>;
};

let cachedTransporter: Transporter | null = null;

export async function sendMail(options: { to: string; subject: string; html?: string; text?: string; }) {
  const host = process.env.SMTP_HOST;
  const port = process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT) : 587;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const from = process.env.MAIL_FROM || user || 'no-reply@example.com';

  if (!host || !user || !pass) {
    console.warn('[MAILER] SMTP not configured; skipping email to', options.to);
    return { skipped: true } as const;
  }

  if (!cachedTransporter) {
    let nodemailer: { createTransport: (opts: Record<string, unknown>) => Transporter } | null = null;
    try {
      // Load nodemailer via eval(require) so Next build doesn't try to resolve it
      // eslint-disable-next-line no-eval
      const req = eval('require');
      const mod = req('nodemailer');
      nodemailer = mod as { createTransport: (opts: Record<string, unknown>) => Transporter };
    } catch {
      console.warn('[MAILER] nodemailer not installed; skipping email to', options.to);
      return { skipped: true } as const;
    }

    if (!nodemailer) {
      console.warn('[MAILER] nodemailer not available after require; skipping');
      return { skipped: true } as const;
    }
    cachedTransporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: user && pass ? { user, pass } : undefined,
    });
  }

  await cachedTransporter.sendMail({ from, ...options });
  return { success: true } as const;
}
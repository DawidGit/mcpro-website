/**
 * Gmail API mailer — sends as the Workspace mailbox (office@mcprogc.com) over
 * HTTPS with an OAuth refresh token limited to the gmail.send scope.
 *
 * Why not SMTP: Gmail SMTP with OAuth needs the full https://mail.google.com/
 * scope (read + send), and an app password gives the same. gmail.send can only
 * send, so a leaked token cannot read the mailbox. The server is shared with
 * another site, so IP-based Workspace SMTP relay is not an option either.
 *
 * The refresh token is revoked when the mailbox password changes; verify()
 * runs at startup so that shows up in the logs instead of on a customer's form.
 */

import MailComposer from 'nodemailer/lib/mail-composer/index.js';
import type { MailMessage, MailTransport } from './devTransport.js';
import { createGoogleAccessToken } from './googleOAuth.js';

const SEND_URL = 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send';
export const GMAIL_SEND_SCOPE = 'https://www.googleapis.com/auth/gmail.send';

export interface GmailApiConfig {
  clientId: string;
  clientSecret: string;
  refreshToken: string;
  /** Injected in tests; defaults to the global fetch. */
  fetch?: typeof fetch;
  now?: () => number;
}

export interface GmailApiTransport extends MailTransport {
  /** Exchanges the refresh token and checks the gmail.send scope. Sends nothing. */
  verify(): Promise<void>;
}

export function createGmailApiTransport(config: GmailApiConfig): GmailApiTransport {
  const doFetch = config.fetch ?? fetch;
  const token = createGoogleAccessToken({
    ...config,
    label: 'Gmail',
    requiredScopes: [GMAIL_SEND_SCOPE],
  });

  return {
    async verify() {
      await token.get();
    },

    async sendMail(mail: MailMessage) {
      const mime = await new MailComposer({
        from: mail.from,
        to: mail.to,
        replyTo: mail.replyTo,
        subject: mail.subject,
        text: mail.text,
        html: mail.html,
        headers: mail.headers as Record<string, string> | undefined,
      })
        .compile()
        .build();

      const accessToken = await token.get();
      const response = await doFetch(SEND_URL, {
        method: 'POST',
        headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ raw: mime.toString('base64url') }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        id?: string;
        error?: { message?: string };
      };
      if (!response.ok || !data.id) {
        if (response.status === 401) token.invalidate(); // token rejected: refresh on the next send
        throw new Error(`Gmail send failed (${response.status}): ${data.error?.message ?? 'no details'}`);
      }
      return { messageId: data.id };
    },
  };
}

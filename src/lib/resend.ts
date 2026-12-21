import { Resend } from 'resend';

/**
 * Email, off by default.
 *
 * Eighteen places in this app sent an email when something happened on the
 * calendar — an entry added, amended, accepted, a note, a memory, a comment, a
 * reminder, a nudge. Push notifications now reach both phones, so every one of
 * those was a second copy of something already delivered, and the inbox filled
 * up with them. It made the app unpleasant to live with, which for a shared
 * calendar is the whole ballgame.
 *
 * The switch lives here rather than at the call sites deliberately. There are
 * too many of them to turn off one by one and be sure, and any new one added
 * later would otherwise start out sending again. Everything routes through
 * this client, so this is the only place that has to be right.
 *
 * To turn it back on, set EMAIL_NOTIFICATIONS=on in the environment. Nothing
 * else needs changing.
 */
const EMAILS_ENABLED = process.env.EMAIL_NOTIFICATIONS === "on";

const real = new Resend(process.env.RESEND_API_KEY || "re_placeholder");

type SendArgs = Parameters<typeof real.emails.send>;

/**
 * Stands in for the client while email is off.
 *
 * Call sites do `await resend.emails.send(...).catch(...)`, so this has to
 * resolve rather than throw, and resolve to something shaped like a result —
 * a rejection here would surface as a failed save on an entry that saved
 * perfectly well.
 */
const silenced = {
  emails: {
    send: async (...args: SendArgs) => {
      const to = (args[0] as { to?: unknown })?.to;
      const subject = (args[0] as { subject?: string })?.subject;
      console.log(`[email] not sent (notifications are off): "${subject}" to ${JSON.stringify(to)}`);
      return { data: null, error: null };
    },
  },
};

const resend = EMAILS_ENABLED ? real : (silenced as unknown as Resend);

export default resend;

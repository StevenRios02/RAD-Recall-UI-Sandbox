import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy notice | RAD Recall",
  description: "Privacy information for the RAD Recall beta waitlist.",
};

export default function PrivacyPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-12 text-foreground">
      <h1 className="mb-6 text-3xl font-semibold">Privacy notice</h1>

      <div className="space-y-5 leading-7">
        <p>The RadRecall team operates the beta waitlist.</p>

        <p>
          When you join the RAD Recall beta waitlist, we collect your email
          address and record the consent wording version and the time you
          consented. The recorded version is <code>launch-waitlist-v1</code>.
          We use these records to operate the beta waitlist and send occasional
          launch and waitlist updates you agreed to receive. Joining does not
          create a learner account or provide beta access. The waitlist does not
          send signup confirmations, notifications, or unrelated campaigns.
        </p>

        <p>
          Waitlist records are stored in a private Supabase table. The
          application server can add records but cannot read or change them;
          public and signed-in application users cannot read the list. Operators
          with authorized access to the Supabase project can access records
          through its private administrative tools.
        </p>

        <p>
          For signup abuse prevention on Vercel, the application uses the
          platform-provided client IP address. It stores a keyed digest of that
          address with rate-limit counters and time-window metadata in a
          separate private Supabase table; that table does not store the raw IP
          address.
        </p>

        <p>
          RAD Recall keeps your email while operating the beta waitlist and
          sending the launch/waitlist updates you agreed to receive. You can
          request removal at{" "}
          <a className="underline underline-offset-2" href="mailto:support@radrecallapp.com">
            support@radrecallapp.com
          </a>
          . A RAD Recall operator with authorized project access handles
          removal requests manually; self-service removal is not available. If
          the waitlist is discontinued, its records will be deleted.
        </p>
      </div>

      <p className="mt-10">
        <Link className="underline underline-offset-2" href="/">
          Back to RAD Recall
        </Link>
      </p>
    </main>
  );
}

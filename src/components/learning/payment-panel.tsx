import { ExternalLink, Hourglass } from "lucide-react";
import { PayByCard } from "@/components/learning/pay-by-card";
import { PendingCode } from "@/components/learning/pending-code";

/** Shown once someone has asked to buy a paid course: how to pay and what happens next. */
export function PaymentPanel({
  courseTitle,
  amount,
  paymentUrl,
  email,
  slug,
}: {
  courseTitle: string;
  amount: number;
  paymentUrl: string;
  email?: string;
  /** Course slug; when given, shows a box for adding a code to this unpaid reservation. */
  slug?: string;
}) {
  return (
    <div className="rounded-xl border border-signal/30 bg-signal/5 p-5 sm:p-6" role="status">
      <p className="flex items-center gap-2 font-display text-xl font-semibold text-foreground">
        <Hourglass size={18} className="text-signal" aria-hidden /> Almost there: complete your payment
      </p>
      <p className="mt-2 text-sm text-muted">
        <strong className="text-foreground">{courseTitle}</strong> is reserved for you. It unlocks as soon as your
        payment of <strong className="text-foreground">${amount.toFixed(2)}</strong> is confirmed.
      </p>
      {slug ? <PayByCard endpoint={`/api/client/courses/${slug}/checkout`} returnId={slug} amount={amount} /> : null}
      <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-muted marker:text-signal">
        <li>
          Pay with Cash App:{" "}
          <a href={paymentUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-bright underline underline-offset-4">
            open Cash App <ExternalLink size={13} aria-hidden />
          </a>
        </li>
        <li>
          In the payment note, add {email ? <strong className="text-foreground">{email}</strong> : "the email on your account"} so it can be matched to you.
        </li>
        <li>Payments are confirmed by hand, usually within a day. Your course then appears under Your studies.</li>
      </ol>
      {slug ? <PendingCode endpoint={`/api/client/courses/${slug}/apply-code`} id={slug} /> : null}
      <p className="mt-4 text-xs text-faint">Prices are in US dollars. If something goes wrong, contact Shane and refunds are reviewed individually.</p>
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { ScrollText } from "lucide-react";
import { Bullets, LegalPage, Section } from "@/components/legal-page";
import { CONTACT_EMAIL } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "The terms for booking sessions, buying courses and using this site.",
};

const link = "text-signal underline underline-offset-4 hover:text-bright";
const Contact = () =>
  CONTACT_EMAIL ? <a href={`mailto:${CONTACT_EMAIL}`} className={link}>{CONTACT_EMAIL}</a> : <>Shane directly, the same way you booked</>;
const B = ({ children }: { children: React.ReactNode }) => <strong className="text-foreground">{children}</strong>;

export default function TermsPage() {
  return (
    <LegalPage
      eyebrow={<><ScrollText size={14} /> Terms</>}
      title="Terms of Service"
      summary="Plain terms for booking sessions, buying courses and using this site. By using it, you agree to them."
    >
      <Section n={1} title="Who these terms are between">
        <p>These terms are between you and Shane Weickum (&ldquo;I&rdquo;), who offers the readings, ceremonies, courses and tools on shaneweickum.com. You must be 18 or older to book, buy or create an account. By using the site you agree to these terms and to the <Link href="/privacy" className={link}>Privacy Policy</Link>. If you do not agree, please do not use it.</p>
      </Section>

      <Section n={2} title="What I offer, and what it is not">
        <p>Tarot, runes, I Ching, numerology and energy cleansing are offered as tools for reflection, symbolism and personal insight. They are not predictions, and I make no promises or guarantees about outcomes.</p>
        <p>None of it is medical, psychological, legal or financial advice, or a substitute for a qualified professional or emergency services. If you are in crisis, please contact the appropriate professionals or emergency services right away. My <Link href="/ethics" className={link}>Code of Ethics</Link> describes how I work and forms part of these terms. You remain responsible for your own choices.</p>
      </Section>

      <Section n={3} title="Booking and payment">
        <Bullets items={[
          "Prices are shown in US dollars. The price shown when you reserve is the price you pay.",
          <><B>Cash App.</B> After you reserve, a Cash App link and the exact amount are shown. Your time is held while payment is outstanding and is confirmed once I have received it. An unpaid hold is released after a limited time (currently 48 hours) so the time can be offered to someone else.</>,
          <><B>Card.</B> When card payment is available, it is processed securely by Stripe, and a successful payment confirms your booking.</>,
          "If a payment is made for a time that is no longer available, I will refund it in full.",
          "You are responsible for any fees your bank or payment app charges.",
        ]} />
      </Section>

      <Section n={4} title="Changes, cancellations and refunds">
        <Bullets items={[
          "You may reschedule or cancel up to 24 hours before your session, online in the Sanctuary where that is available, or by contacting me.",
          "If you cancel at least 24 hours ahead, you are entitled to a full refund of what you paid for that session.",
          "Within 24 hours of the session, I will consider requests individually and kindly, but I do not promise a refund.",
          "If I need to reschedule or cancel, I will tell you as early as I can and offer a new time or a full refund.",
          "Sessions that run late because of your own lateness are not extended beyond the booked time.",
        ]} />
      </Section>

      <Section n={5} title="Energy work and consent">
        <p>I ask for your clear, informed consent before any ritual or energy work, and you can decline or stop at any point. For home, space or business cleansings you confirm that you have the right to allow the work at that location.</p>
      </Section>

      <Section n={6} title="Courses">
        <Bullets items={[
          "A paid course gives you a personal, non-transferable licence to read its lessons and take its quizzes for your own study.",
          "A course unlocks once I confirm your payment. If something goes wrong with a purchase, contact me and refunds are reviewed individually.",
          "You may not share your account, copy, resell, record or republish course material.",
          "A certificate shows that you completed a course. It is not an accredited qualification and does not license you to practise anything.",
          "Course content is educational and reflects my interpretation. Where it describes a tradition, it says so; it does not claim that any practice has been scientifically proven.",
        ]} />
      </Section>

      <Section n={7} title="Your account">
        <p>Keep your sign-in details to yourself and tell me if you think someone else has used your account. You are responsible for what happens under it. You can export your data or delete your account at any time from Settings. I may suspend or close an account that is used to harm others, to abuse the site or in breach of these terms.</p>
      </Section>

      <Section n={8} title="Your content">
        <p>What you write in your journal, saved people and notes remains yours, and I use it only as the Privacy Policy describes. If you send a testimonial, you give me permission to publish it, shortened if needed, under the name you gave me, and you can ask me to remove it at any time.</p>
      </Section>

      <Section n={9} title="Acceptable use">
        <Bullets items={[
          "Do not try to break into the site, overload it, scrape it in bulk or get around its limits or protections.",
          "Do not use it to harass anyone, to impersonate someone, or to enter other people&rsquo;s personal details without their right to share them.".replace("&rsquo;", "’"),
          "Do not use anything on it for an unlawful purpose.",
          "In the friends area and chat: be kind, no harassment, hate, threats or sexual content, and keep what a friend shares in a reading private. You must be 18 or older. I may hide messages and pause or remove a member’s access to friends and chat if these rules are broken. Readings and chat are for reflection and learning, not medical, legal, financial or crisis advice.",
          "Promo codes are for the person they were given to, cannot be sold, and may be switched off or limited by me at any time.",
        ]} />
      </Section>

      <Section n={10} title="Ownership">
        <p>The site, its text, the Codex and calculators, the course material, the images and the design belong to me or my licensors. You may read and use them personally. You may not copy or republish them without my written permission. Names of traditions, symbols and historical figures belong to everyone, and I respect the cultures they come from.</p>
      </Section>

      <Section n={11} title="No guarantees and limits on liability">
        <p>I take care with the site and with every session, but I provide them &ldquo;as is&rdquo;. I do not promise that the site will always be available or error-free, or that any reading will give a particular result. To the fullest extent the law allows, I am not liable for indirect or consequential losses, or for decisions you make based on a reading, and my total liability for anything arising from a service is limited to the amount you paid for it. Nothing in these terms limits any right you have under the law that cannot be limited.</p>
      </Section>

      <Section n={12} title="Changes and contact">
        <p>I may update these terms. When I do, I will change the date at the top, and a significant change will be noted on the site. If you keep using the site after a change, you accept the new terms. Questions are welcome: contact <Contact />.</p>
      </Section>
    </LegalPage>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { Lock } from "lucide-react";
import { Bullets, LegalPage, Section } from "@/components/legal-page";
import { CONTACT_EMAIL } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "What information this site collects, why, who handles it, how long it is kept and how to control it.",
};

const link = "text-signal underline underline-offset-4 hover:text-bright";
const Contact = () =>
  CONTACT_EMAIL ? <a href={`mailto:${CONTACT_EMAIL}`} className={link}>{CONTACT_EMAIL}</a> : <>Shane directly, the same way you booked</>;
const B = ({ children }: { children: React.ReactNode }) => <strong className="text-foreground">{children}</strong>;

export default function PrivacyPage() {
  return (
    <LegalPage
      eyebrow={<><Lock size={14} /> Privacy</>}
      title="Privacy Policy"
      summary="You are trusting me with personal things. This page says exactly what I keep, why, who else touches it and how you stay in control."
    >
      <Section n={1} title="Who this covers">
        <p>This policy covers shaneweickum.com, including the booking pages, the Sanctuary (your account area), the numerology tools and the DreamWell courses. In it, &ldquo;I&rdquo; means Shane Weickum, the person who runs the site and decides what is collected and why.</p>
        <p>The short version: I collect what I need to run your sessions and your account, I do not sell your information, and I do not run advertising or analytics trackers on this site.</p>
      </Section>

      <Section n={2} title="What I collect">
        <Bullets items={[
          <><B>Account details.</B> Your name, email address and timezone. Your password is stored only as a salted hash, so I cannot read it. If you add a passkey, I store its public key and a label, never anything that could be used to sign in elsewhere.</>,
          <><B>Bookings.</B> The service, the time, any notes you write, and the payment status and method. If you book without an account, I create a record under your email so I can run the session.</>,
          <><B>Numerology details, only if you share them.</B> A birth name and birth date entered with a booking are saved with that booking. The public numerology calculator works out your chart in your own browser; nothing is sent to me unless you choose to book or save it.</>,
          <><B>Saved people.</B> In the Sanctuary you can save names, birth dates and Hebrew names (yours or other people&rsquo;s) to reuse in the calculator. They are private to your account. You can choose to share one with me; I can see only the ones you share, and you can stop at any time.</>,
          <><B>Journal.</B> Entries you write in your Sanctuary journal. They are tied to your account and are not shown in my admin screens.</>,
          <><B>Divination Studio readings.</B> The practice readings you do for a seeker: the seeker&rsquo;s name or nickname, their question, the cards drawn, your quiz answers and your notes, along with any custom spreads you design. Please use a first name or nickname, and only write about real people with their permission. They stay private to your account unless you choose to read with a friend, and then your friend sees the readings you share with them.</>,
          <><B>Friends and chat.</B> If you make a friends profile: your handle, display name and short bio (shown to other members who search for you), your friend list, blocks, and the messages you send. Messages are visible to the person or people in that conversation, and to me if a message is reported or I need to keep the community safe. Your email address is never shown to other members. I do not read ordinary conversations.</>,
          <><B>Courses.</B> Your enrolment, which lessons you have completed, quiz scores and certificates.</>,
          <><B>Testimonials.</B> If you send one, the words and the name you want shown. I read it first, and it is public only if I publish it.</>,
          <><B>Payments.</B> I record that a payment was made, how much, by which method, and the reference. Card payments are taken by Stripe (see section 4); I never see or store your card number. Cash App payments happen in Cash App; I see the amount and who sent it.</>,
          <><B>Technical information.</B> To limit abuse, the site briefly keeps a scrambled (hashed) form of your network address alongside a counter. It cannot be turned back into your address, and expired counters are deleted daily. My hosting provider also keeps ordinary server logs.</>,
        ]} />
      </Section>

      <Section n={3} title="Why I use it">
        <Bullets items={[
          "To run your sessions: scheduling, preparing your chart, taking payment and sending you what you need.",
          "To run your account, journal, saved people and course progress.",
          "To keep the site secure and prevent abuse.",
          "To keep business and tax records that the law expects me to keep.",
          "With your permission, to publish a testimonial or to see a chart you chose to share.",
        ]} />
        <p>I do not use your information for advertising, I do not build marketing profiles and I do not sell or rent it.</p>
      </Section>

      <Section n={4} title="Who else handles it">
        <p>I use a small number of service providers who process information on my behalf, and only to provide their service.</p>
        <Bullets items={[
          <><B>Supabase</B>, which hosts the database where your account and records are stored.</>,
          <><B>Vercel</B>, which hosts the website and keeps server logs.</>,
          <><B>Stripe</B>, which takes card payments when that option is switched on. Stripe handles your card details under its own privacy policy.</>,
          <><B>Cash App (Block, Inc.)</B>, where you send payment yourself if you choose that option, under its own terms.</>,
        ]} />
        <p>These providers may process information in the United States or other countries where they operate. I do not send email through any outside service yet; if that changes, I will name the provider here first. If the law requires me to disclose information, or to protect someone&rsquo;s safety, I may do so, and I will tell you when I am allowed to.</p>
      </Section>

      <Section n={5} title="Cookies and similar storage">
        <p>I use only what the site needs to work, and no advertising or analytics cookies.</p>
        <Bullets items={[
          <><B>client_session</B>: keeps you signed in to the Sanctuary. It lasts up to 7 days, is not readable by scripts and is deleted when you log out.</>,
          <><B>pk_challenge</B>: a short-lived (5 minute) code used once while you sign in with a passkey.</>,
          <><B>Temporary browser storage.</B> Your browser remembers that you have already seen the entrance animation during the current visit and, if you choose to bring your numbers from the calculator to a booking, holds your name and birth date for that one step. Both disappear when you close the tab.</>,
        ]} />
        <p>The site&rsquo;s fonts are bundled with the site itself, so your browser does not contact a font service when you visit.</p>
      </Section>

      <Section n={6} title="Sensitive things you may tell me">
        <p>Divination and reflection are personal. You may share birth details, or questions about relationships, health, grief or beliefs. Please share only what you are comfortable with. I treat these with extra care: I do not publish them, and I use them only for your session or account. My <Link href="/ethics" className={link}>Code of Ethics</Link> commits me to confidentiality. I am not a doctor, therapist or lawyer, and what you tell me is not covered by the legal confidentiality that applies to those professions.</p>
      </Section>

      <Section n={7} title="How long I keep it">
        <Bullets items={[
          <><B>Journal:</B> for the period you choose in Settings (30, 90, 180 or 365 days, or forever). The default is 365 days, and older entries are deleted automatically.</>,
          <><B>Account, saved people and course progress:</B> until you delete your account.</>,
          <><B>Booking and payment records:</B> kept for business and tax purposes even after you delete your account. When you delete it, I remove your name, email, the notes and birth details you gave and any reading summary, so what remains is an anonymous record: the date, service, amount and payment reference. My own private notes about a session may remain with that record.</>,
          <><B>Abuse-prevention counters:</B> deleted daily once they expire.</>,
          <><B>Server logs:</B> kept by my hosting provider for the period set by its own policy.</>,
        ]} />
      </Section>

      <Section n={8} title="Your choices and rights">
        <Bullets items={[
          <><B>See and download your data.</B> Settings in the Sanctuary has an export of your account, journal, Studio readings, saved people, bookings and courses.</>,
          <><B>Delete your account.</B> Also in Settings. It removes your journal, Studio readings, friends profile, friendships and messages, saved people, enrolments, passkeys and sign-in, and anonymises your booking records as described above.</>,
          <><B>Control sharing.</B> Stop sharing a saved person with me at any time from My people.</>,
          <><B>Change journal retention</B> whenever you like.</>,
          <><B>Ask me.</B> To correct something, to ask what I hold about you or to request deletion, contact <Contact />. Depending on where you live, you may have further rights, such as objecting to or restricting a use. I will respond within a reasonable time, and no later than the law requires.</>,
        ]} />
      </Section>

      <Section n={9} title="Security">
        <p>The connection to the site is encrypted. Passwords are hashed. Sign-in cookies cannot be read by scripts. Your data is stored in a private database that the public cannot query directly, and the site limits repeated attempts to guess passwords or abuse forms. No system is perfectly secure. If something happens that puts your information at risk, I will tell the people affected and the authorities where I am required to.</p>
      </Section>

      <Section n={10} title="Age">
        <p>This site and its services are for people aged 18 and over. I do not knowingly collect information about children. If you believe a child has given me information, contact me and I will delete it.</p>
      </Section>

      <Section n={11} title="Changes and contact">
        <p>When I change this policy I will update the date at the top and, for significant changes, put a notice on the site. Questions about your privacy are welcome: contact <Contact />.</p>
        <p>See also the <Link href="/terms" className={link}>Terms of Service</Link>.</p>
      </Section>
    </LegalPage>
  );
}

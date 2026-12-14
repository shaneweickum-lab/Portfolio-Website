# Community area: plan and decisions

## Name

Sacred-geometry options, with my pick first:

1. **The Vesica** (recommended). The *vesica piscis* is the almond shape where two circles overlap, each passing through the other's centre. It is the oldest picture of "two becoming a shared space", which is exactly what a community is, and it is distinctive enough to own as a name and a logo (two overlapping rings).
2. **The Flower of Life.** The most recognisable pattern, built from overlapping circles. Warm and familiar, but heavily used by other brands.
3. **The Seed of Life.** Seven circles from the first act of creation. Suits a beginners' feel.
4. **Metatron's Cube.** Striking, but reads as heavier and more esoteric.
5. **The Merkaba.** Familiar in spiritual circles, but its meanings vary a lot between traditions.

## Who gets in: access earned by a paid course or a reading

Membership is **earned by paying for something**, not by signing up. A verified Sanctuary client is a member when **either** is true:

- **A paid course.** They have an active, payment-confirmed enrolment in any paid course (the free intro course does not count).
- **A reading.** They have a confirmed, paid appointment (any service with a price above zero).

How this works in practice:
- Access is **computed from existing records** (enrolments and appointments), not a separate list, so Cash App payments you confirm by hand and Stripe payments both unlock it with no extra step.
- If a payment is refunded, an appointment is cancelled or an enrolment is withdrawn, access is withdrawn with it.
- You can also **grant or revoke access by hand** for a client (a gift, a friend, a teacher, a ban).
- Non-members see a short "The Vesica opens with a course or a reading" page with links to both. That page also sells the community without exposing any posts.

Open question (decision 1 below): does access last forever once earned, or run for a set time after a reading?


A small, calm social space for metaphysics, inside the Sanctuary. Name: **The Vesica** (decided direction: a sacred-geometry name; alternatives below). This is a proposal for you to react to; nothing is built yet.

## Principles
1. **Small on purpose.** A hearth, not a feed. No algorithmic ranking, no follower counts, no direct messages in the first version.
2. **Reflection, not authority.** The site's stance is that tarot, runes and numerology are tools for reflection and make no predictions. Community rules reinforce that (no diagnoses, no medical, legal or financial advice, no "readings for strangers" that claim certainty).
3. **Privacy first.** Birth data, journals and saved people never become public by accident. Sharing is always a deliberate, revocable choice (the same pattern as Codex sharing).
4. **Safe by default.** Verified accounts only, an adult-only rule, new-member approval, one-tap report and block, and a moderation queue Shane can run from his phone.

## What members can do (version 1)
- **A handle and a short bio.** A display name that is not their real name by default, and an optional avatar chosen from the site's tarot art (no uploads in v1, which removes most image-moderation risk).
- **Rooms.** A handful of topic spaces: Tarot, Runes, Numerology, Dreams, Rituals and Cleansing, Questions for Beginners, Course Study Hall. Shane can add or retire rooms.
- **Posts and replies.** Plain text with a few allowed formats (bold, italic, lists). No raw links at first (a link list needs moderation); no HTML.
- **One reaction.** "Resonates", one per person per post. No downvotes.
- **Share a card pull.** A button on the daily card ("Share to The Vesica") posts the card, its art and the member's own words.
- **Share a chart, optionally.** Attach a numerology result a member chooses to show (numbers only, never the birth date or full name).
- **Report, mute, block.** Every post and reply has a report; members can mute or block a person.
- **From Shane.** Pinned posts and an announcements room members cannot post in. Also a weekly prompt ("Draw one card for the week and tell us what you notice").

## What stays out of version 1
Direct messages, follower graphs, image or video uploads, public (logged-out) reading, member-to-member readings for pay, live chat, and anything that ranks people by popularity.

## What it needs underneath (prerequisites from the audit)
1. **Email delivery** (verification, password reset, notifications). Without it there is no trustworthy identity.
2. **A shared rate limiter** for posting, replying, reacting and reporting.
3. **Terms, privacy policy and community guidelines**, with an 18+ confirmation at join.
4. **Moderation tooling** in the Observatory: a queue of reported and pending items, hide, restore, warn, mute and ban, and a log of every action.
5. **Notifications:** push (already built for the admin) for Shane, and email or in-app for members (replies, a moderator decision).

## Data model (sketch)
All tables RLS-on and server-only, like the rest of the platform.
- `community_access_grants` (client_id, reason: manual, expires_at, granted_by, note) for hand-made grants only; course and reading access is computed.
- `community_members` (client_id, handle unique, bio, avatar, status: pending/active/muted/banned, joined_at, guidelines_accepted_at, adult_confirmed_at)
- `community_rooms` (slug, name, description, posting: members/admin-only, sort, active)
- `community_posts` (room_id, member_id, body, kind: text/card/chart, attachment jsonb, status: visible/hidden/pending, pinned, created_at, edited_at)
- `community_replies` (post_id, member_id, body, status, created_at)
- `community_reactions` (post_id or reply_id, member_id, unique)
- `community_reports` (target, reporter_id, reason, status, resolved_by, note)
- `community_blocks` (blocker_id, blocked_id)
- `community_actions` (audit log of moderator actions)

## Phases
- **Phase 0, prerequisites (about a week of work):** email sending with verification and password reset, shared rate limiter, legal pages, commit the e2e tests and add CI.
- **Phase 1, the room (MVP):** members and handles, rooms, posts, replies, "resonates", report, mute and block, "From Shane" announcements, admin moderation queue, push for reports. Members-only (inside the Sanctuary).
- **Phase 2, woven in:** share a daily card, share a numerology result, a study hall room per course with a cohort feel, weekly prompt, email digest.
- **Phase 3, only if it earns it:** events and live reading nights, member badges (course completions), optional paid membership tier, public read-only room for discovery and search traffic.

## Decisions I need from you
1. **How long does access last?** Course buyers keep it for as long as the enrolment is active. For a reading, do you want it for a set period (my suggestion: 90 days after the reading, renewed by each new one), for as long as they remain a client, or forever? Does a single $40 three-card reading qualify, or only readings above a price you choose?
2. **Visibility.** Members-only (my recommendation for v1, which suits earned access) or public to read?
3. **Identity.** Handles by default, with real names optional? (Recommended.)
4. **Approval.** Do you approve each new member, or only each new member's first post? How much moderation time can you give per day? This sets how tight the controls need to be.
5. **Images.** Tarot-art avatars only (recommended), or allow uploads later?
6. **Rooms.** Is the starting list right? Any rooms you do not want (for example, anything on health, grief or mediumship that you would rather not host)?
7. **Name and tone.** Is "The Vesica" the name, and how formal should the community rules read?
8. **Money.** Access comes with a course or a reading (decided). Is there ever a stand-alone membership for people who want the community without either?

## Risks to plan for
- **Moderation load** falls on you. Mitigations: small rooms, new-member approval, reports routed to your phone, a conservative auto-hide after several reports.
- **People in distress** may post in a metaphysics space. Add a pinned "if you are in crisis" note with local resources and a rule that moderators never give crisis advice in the thread.
- **Predictive or medical claims** in posts; the guidelines and a reminder in the composer address this.
- **Impersonation and spam;** email verification, rate limits and approval handle most of it.
- **Legal:** the privacy policy and terms, an 18+ rule, a takedown process, and a decision on whether posts are deleted or anonymised when a member deletes their account (I recommend deleting them).

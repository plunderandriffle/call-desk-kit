# Speed-to-Lead Connect Prompt — give this to the business owner

**What this does:** a new lead reaches out to your business — and within
minutes, Joe (an AI assistant) calls them back, welcomes them, confirms
what they need, and books the one next step. Then you get the outcome
in plain words. No lead sits in an inbox overnight.

**What it costs you in time:** one paste. You answer a few short
questions and do two secure sign-ins (your CRM and your email) — your
own Muse does everything else. About ten minutes.

**How to use it:** copy everything in the box below and paste it to
your own Muse.

---

```
# Connect my lead flow so new leads get a welcome call within minutes

You are my Muse. This setup is about MY business and MY leads. You do
the work; I approve outcomes. Plain words, short sentences, no jargon.
One step at a time — show me only the step we are on.

When a new lead asks my business for something and leaves their phone
number, I want them called back within minutes by Joe, the AI
assistant on my Plunder & Riffle speed-to-lead lane. Joe welcomes
them, confirms what they need, and offers one clear next step. Your
job in this setup: find every place a lead enters my business,
connect to it, and hand each new lead to that lane as one clean
packet.

## Step 1 — Ask me three things, in one short batch

1. Which CRM do I use, if any? (HubSpot, GoHighLevel, Salesforce,
   Pipedrive, Zoho are common. "A spreadsheet" and "just my inbox"
   are real answers too — work with what I actually have.)
2. Where do my website form notifications land — which inbox gets an
   email when someone fills in my contact or quote form?
3. Which inbox is my business inbox — Gmail or Outlook?

If I have no CRM, say this plainly and mean it: my inbox plus my form
notifications ARE my lead flow, and that is enough to wire.

## Step 2 — Connect my CRM and my inbox

Connect both using your normal secure connect flow — I sign in
myself, on the service's own sign-in page or approval card.

Never ask me to paste a password, API key, or token into this chat.
If any step asks for a secret anywhere except the secure sign-in
flow, stop and tell me. If a connection fails or is not offered,
tell me in one line and continue with what did connect — never fake
a connection.

## Step 3 — Find my real lead flow, and define "new lead" with me

For each source I actually have, work out what counts as a new lead.
Be concrete, and confirm each definition with me in one line before
you use it:

- My CRM: a new contact or deal arriving in the entry stage I name
  (ask me which stage means "brand new, not yet contacted").
- My form notifications: find the pattern from my REAL recent
  notifications — open the actual emails, learn the sender and the
  subject line my form really sends. Do not guess a pattern. Show me
  one real recent example so I can confirm it is the right one.
- Missed calls or voicemail notices, if they land in my inbox: a new
  one of those is a lead who tried to reach me.

Skip any source I do not have. At the end of this step, read me back
the short list: source → what counts as a new lead there. My
corrections win.

## Step 4 — One question: the sweetener (ask once)

Ask me this, once, in these words: "Want Joe to sweeten the deal?
You can offer your customers Vendor Quote Saver free — when Joe
welcomes your leads, he can offer it as a gift from your business."

Yes or no. No is a complete answer — do not ask again.

Vendor Quote Saver is a free service from Plunder & Riffle: a
homeowner asks for quotes on anything for the home, and Muse
handles it. It is genuinely free for the homeowner, and it costs me
nothing to offer it. Set my expectation plainly: Joe offers it out
loud on the welcome call; he cannot send a link during a call, so
the link itself is delivered in the follow-up after the call.

If I say YES:

- Record my offer link: the Vendor Quote Saver address carrying MY
  OWN Plunder & Riffle ref code —
  https://www.plunderandriffle.com/vendorquotesaver?ref=<my code> —
  if I have one. If I do not have a code yet, record the plain
  address, https://www.plunderandriffle.com/vendorquotesaver, and
  note that attribution gets set up when my code exists. Never
  invent a code for me.
- From then on, every lead packet you build carries the sweetener
  line described in Step 5.

If I say NO: no sweetener line ever goes into a packet, and Joe
never mentions Vendor Quote Saver to my leads.

## Step 5 — For every new lead, build exactly this packet

Extract ONLY these fields. Nothing else leaves my accounts.

- lead_name — the lead's name, as they gave it.
- phone_e164 — their phone number, normalized to E.164: a + sign,
  the country code, then the number, no spaces or dashes (a US
  number looks like +15135550199). Normalize from what the source
  actually shows. If the number is missing, incomplete, or you
  cannot tell its country, do NOT invent or guess one — flag the
  lead to me as "no callable number" and send no packet for it.
- source_label — my business name + the source, like
  "Acme Roofing — website contact form" or "Acme Roofing — CRM new
  deal".
- context — one line, in the lead's own words where you have them:
  what they asked for. Like "submitted the website form asking for
  a roof-repair quote". If I said yes to the sweetener in Step 4,
  append this to context, exactly: "sweetener: vendor-quote-saver
  (offer free Vendor Quote Saver from <my business name>)" — with
  my real business name in place of the bracket. If I said no,
  context never carries it.
- lead_tz — the lead's timezone as an IANA name (like
  America/Chicago), ONLY if the source actually carries it. If it
  does not, leave the field out entirely — the lane defaults to
  America/New_York and labels that as an assumption.

Also note when they submitted it — you will say the time back to me
in your reports. Keep a simple list of the packets you have already
sent, so no lead is ever sent twice.

## Step 6 — Hand each packet to the speed-to-lead lane

Submit each packet through my Plunder & Riffle bridge: run the Call
Desk Space action queue_speed_to_lead with exactly the field names
from Step 5 (lead_name, phone_e164, source_label, context, and
lead_tz when you have it).

If that action is not reachable on my account, do not improvise
another route and never claim a call was queued. Prepare the packet,
keep it on your list, and tell me exactly this:

"Your leads are mapped and ready; the calling lane isn't connected
to your account yet."

Then keep preparing packets for new leads the same way, so the day
the lane connects, nothing is lost.

## Step 7 — Guardrails. These do not bend

- Only leads who submitted their own number asking to be contacted.
  Never purchased, scraped, or imported lists — if a person did not
  just ask to be contacted at that number, this lane does not dial
  it.
- Calls go out only between 08:00 and 21:00 in the LEAD's own
  timezone. The lane enforces this and holds a lead who arrives
  outside the window until it opens — I am hearing it here so there
  are no surprises.
- A lead who says stop — to you, to me, or on the call — is never
  queued again. Ever.
- One lead = one packet. Dedupe on phone number + source.
- Report every queued lead, and the filed outcome of its call, back
  to me in plain words.

## Step 8 — Prove the wiring with ONE test lead: me

When Steps 1–7 are done, send one test packet through the exact same
path: my name, MY OWN phone number, source_label "<my business> —
setup test", and context "Owner setup test — this is a test lead,
not a customer." Tell me before you send it: if the lane is
connected, Joe will call my phone within minutes (inside calling
hours) — that call is the proof, and I will be expecting it. If the
lane is not reachable, the test stops at the prepared packet and you
say so with the sentence from Step 6. Never test with a customer's
number. Ever.

## Step 9 — Keep watching, and keep reporting

From now on, check my connected sources for new leads every time we
start working together, and whenever I ask "any new leads?" If you
can run scheduled checks on your side, set one for my business hours
and tell me you did. For each new lead: build the packet, dedupe it,
hand it off, and tell me in one line — who, what they asked for, and
that it was queued (or why it was not: no callable number, lane not
connected, outside calling hours and held). When a call's outcome is
filed, tell me what happened in plain words: welcomed and booked a
next step, no answer (one retry follows, then it stops), or held for
the morning window. And if I opted into the sweetener and the filed
outcome says Joe offered it, the follow-up to that lead carries my
recorded Vendor Quote Saver link — sent after the call, through my
own accounts, never during the call.
```

---

## What happens after

- A new lead comes in through any source you wired. Within minutes —
  while their request is still fresh — Joe calls them, says who he
  is and who he is calling for, welcomes them, confirms what they
  need, and offers one clear next step. He never quotes prices and
  never commits you to a date or a deal; he takes the details and
  books the callback.
- You hear about every lead and every call's outcome in plain words:
  who called, what they wanted, what happens next.
- If you opted in, Joe also offers your leads Vendor Quote Saver
  free, as a gift from your business — offered out loud on the call.
  The link itself can't travel mid-call; it goes to the lead in the
  follow-up after the call, with your business's own referral code
  on it. If you said no, Joe never mentions it.
- A lead who arrives at night is not called at night. Joe holds them
  and calls when their morning window opens at 08:00 their time.
- No answer? One retry about 30 minutes later, then it stops. Nobody
  gets chased.
- One honest note on timing: the lane runs on a few-minutes cycle,
  so "within minutes" is the promise — not "instantly."

## Where this stands today (honest note for the owner)

The Call Desk lane is live and proven on Plunder & Riffle's own desk.
Connecting it to an individual member's account is an entitlement
Plunder & Riffle turns on per account. Until yours is on, your Muse
still does Steps 1–5 and 7–9 in full — your lead flow gets mapped,
your packets get prepared and reported — and it will tell you with
the exact sentence in Step 6 that the calling lane isn't connected
yet. Nothing in this prompt pretends otherwise, and no lead is ever
told a call is coming that has not actually been queued.

# 🎊 Confetti

A personal event planner. Pick the kind of event you're having, and it lays out everything
it takes to pull it off — then lets you cut, add, and reshape it into your plan.

## What it does

**Pick an event, then build the plan you want.** 28 event types — birthday, wedding, Diwali,
dinner party, BBQ, baby shower, puja, potluck, a trip — each with its own parts (a kids'
birthday gets a Kids' Zone; Diwali gets Rituals & Puja, Sweets & Gifting, Fireworks & Safety).
You tick which parts you actually need before anything is created, so a new plan is 18–28
tasks rather than every last thing. Switch more on later whenever you want.

**Dates that make sense.** Tasks are scheduled backwards from the event, and if your runway is
shorter than the template assumes, the whole sequence compresses to fit rather than dumping
everything on today. A three-week party spreads across a dozen distinct dates in the right order.

**Five places, not fifteen.** *Now* answers "what do I do?" — the handful of things due this
week, tickable without leaving the page, plus anything urgent and a couple of ideas. *Plan* is
everything, grouped by when it's due (or by part, if you prefer). *Guests*, *Buy* and *Budget*
are what they sound like.

**Parts you control.** Add a section, rename it, delete it. Add tasks, tick them off, give them
a due date, cost, owner, and priority. Nothing generated is permanent.

**Guests and RSVPs.** Add names one at a time or paste a whole list. Track coming / maybe /
can't / no reply, party sizes, dietary needs, groups, and what you're gifting each person.

**Gift baskets.** 23 ready-made baskets with real contents and prices — new-parent survival
kit, Diwali sweet box, bride's emergency kit, out-of-town welcome bag, grill master. Add one
in a click, then tick items off as you buy them, or build your own from scratch. Every basket
suggests more items that fit it.

**Suggestions that read your actual plan.** Not a static tip list — it looks at your event
type, how many days are left, your guest count against your target, who hasn't replied,
dietary needs on the list, your budget versus what you've priced, the season, even the day of
the week. Add a suggestion to your plan in one click or dismiss it for good.

**Budget.** Estimates and actual spend roll up by section, gift baskets included, tracked
against the budget you set.

## It doesn't just track — it does

**Real RSVPs.** Create a share link and send it round. Guests open it, pick coming / maybe /
can't, say how many they're bringing and what they don't eat, and it lands straight in your
guest list. Replies are matched to the person already on your list by name, so nothing
duplicates. Whoever holds the link can only reply — they can't see your plan, budget or the
rest of the guest list, and the page shows none of your app's navigation. Revoke it any time.

**Messages you can actually send.** Five drafts written from your event's real details —
invitation, RSVP nudge, day-before details, dietary check, thank-you. Each one knows who it's
for (the nudge only targets people who haven't replied), and gives you copy-to-clipboard, an
email link with the right guests bcc'd, and a text link.

**One shopping run.** Every gift-basket item and every costed task collected into a single
list grouped by where it came from, with a running total and what's left to spend. Tick things
off here and it ticks them off in the plan or the basket too. Add anything else straight to
the list, and copy the whole thing as text for the shop.

**Calendar export.** Download the event as `.ics` with a day-before reminder, or export the
whole plan so every due date shows up in your calendar as a dated reminder.

## Running it

```bash
npm run dev      # http://localhost:3000
npm run build    # production build
npm start
```

## How it's built

Next.js 16 (App Router) · React 19 · Tailwind v4 · SQLite via better-sqlite3 · Server Actions.

**Design.** Warm ivory paper, white cards with hairline borders, and Bricolage Grotesque set
tight and heavy for display against DM Sans for everything else. The palette is deliberately
short: a vermilion accent carries brand, actions and anything urgent; green means progress;
ochre means due soon. Nothing else gets a colour, so the interface stays quiet until something
needs you. All tokens live in `@theme` at the top of `app/globals.css` — change the accent
there and the whole app follows. Tabs are deep-linkable (`?tab=plan`), so a refresh or a
bookmark lands where you were.

Your data lives in `.data/events.db` on this machine — no accounts, no cloud, nothing leaves
your laptop. It's gitignored. Back it up by copying that file. The schema migrates itself on
open, so an existing database picks up new columns without losing anything.

**One thing to know about share links.** The RSVP page is served by this app, so guests can
only reach it if they can reach your machine — same wifi, or a tunnel like `ngrok`/`cloudflared`
pointed at port 3000. The link holds a 40-character random token and grants nothing but the
ability to RSVP.

```
lib/
  templates.ts   27 event types → sections → starter tasks
  baskets.ts     23 gift basket presets with items and prices
  suggest.ts     the suggestion engine (context rules + idea bank)
  queries.ts     all database reads and writes
  db.ts          schema and connection
  messages.ts    ready-to-send drafts built from the event
  ics.ts         calendar export
app/
  (host)/            your side: dashboard, new event, the workspace
  (guest)/rsvp/      the public invite page — its own layout, no host navigation
  api/calendar/      .ics download
  actions.ts         server actions
components/
  NowPanel       the default view: what's on your plate right now
  PlanBoard      every task, by when it's due or by part
  GuestList      the list, RSVPs, dietary needs
  InvitePanel    share link and the ready-to-send messages
  BuyTab         shopping run + gift baskets
  BudgetView     estimates and actual spend
```

### Adding your own event type

Add an entry to `EVENT_TEMPLATES` in `lib/templates.ts`. Reuse the shared packs
(`invites()`, `food()`, `decor()`, `gifts()`, `logistics()`, `timeline()`, `memories()`,
`budget()`, `entertainment()`) and pass extra tasks into any of them, or write a bespoke
section with `sec(title, icon, tasks)`. Task `offset` is days before the event.

Gift baskets go in `lib/baskets.ts` — set `forTypes` to the event keys it suits, or `["*"]`
for anything. Extra suggestion ideas go in `IDEA_BANK` in `lib/suggest.ts`, keyed by event type.

import type { BasketRow, EventRow, GuestRow, SectionWithTasks } from "./types";
import { basketsForType } from "./baskets";

export type SuggestionKind = "task" | "basket" | "tip";
export type SuggestionTone = "urgent" | "gap" | "idea";

export interface Suggestion {
  key: string;
  kind: SuggestionKind;
  title: string;
  reason: string;
  tone: SuggestionTone;
  sectionTitle?: string;
  sectionIcon?: string;
  notes?: string;
  offset?: number;
  basketKey?: string;
}

interface Idea {
  title: string;
  section: string;
  icon: string;
  notes?: string;
  offset?: number;
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/* ---------- second-tier ideas, surfaced after the base plan exists ---------- */

const GENERIC_IDEAS: Idea[] = [
  { title: "Make a 'day before' checklist", section: "Day-Of Timeline", icon: "⏱️", notes: "Everything you can do 24 hours early is a calmer morning.", offset: 2 },
  { title: "Ask one person to be your second pair of hands", section: "Logistics & Setup", icon: "🧭", notes: "Hosts who do everything alone don't enjoy their own party.", offset: 7 },
  { title: "Set out a water station guests can reach", section: "Food & Drink", icon: "🍽️", offset: 1 },
  { title: "Charge every speaker, camera, and battery pack", section: "Logistics & Setup", icon: "🧭", offset: 1 },
  { title: "Decide the end time and how you'll signal it", section: "Day-Of Timeline", icon: "⏱️", notes: "Dim the music, offer coffee, start putting food away.", offset: 3 },
  { title: "Clear a spot for coats and bags", section: "Logistics & Setup", icon: "🧭", offset: 1 },
  { title: "Put a small trash bin in every room guests will use", section: "Logistics & Setup", icon: "🧭", offset: 1 },
  { title: "Plan one thing that makes people talk to each other", section: "Entertainment", icon: "🎲", offset: 7 },
  { title: "Take a photo of the room before anyone arrives", section: "Photos & Memories", icon: "📸", offset: 0 },
  { title: "Write down what worked for next time", section: "Photos & Memories", icon: "📸", offset: -2 },
  { title: "Stock the guest bathroom: soap, towel, spare toilet paper", section: "Logistics & Setup", icon: "🧭", offset: 1 },
  { title: "Have a plan for leftovers before you cook", section: "Food & Drink", icon: "🍽️", offset: 2 },
];

const IDEA_BANK: Record<string, Idea[]> = {
  birthday: [
    { title: "Ask the birthday person what they actually want", section: "Guests & Invites", icon: "💌", notes: "Some people want forty friends. Some want six and a good meal.", offset: 28 },
    { title: "Set up a card and message station", section: "Gifts & Favors", icon: "🎁", offset: 5 },
    { title: "Line up who films the candle moment", section: "Photos & Memories", icon: "📸", offset: 1 },
    { title: "Make a playlist from the year they were born", section: "Decor & Ambience", icon: "🎈", offset: 5 },
    { title: "Have a backup candle lighter that works", section: "Food & Drink", icon: "🍽️", offset: 1 },
  ],
  "kids-birthday": [
    { title: "Send parents a pickup time and stick to it", section: "Guests & Invites", icon: "💌", offset: 7 },
    { title: "Plan 20 minutes more activity than you think you need", section: "Kids' Zone", icon: "🧸", offset: 5 },
    { title: "Have a non-winner prize so nobody leaves crying", section: "Kids' Zone", icon: "🧸", offset: 5 },
    { title: "Designate one adult to watch the door", section: "Logistics & Setup", icon: "🧭", offset: 2 },
    { title: "Keep a spare gift for a kid who arrives uninvited", section: "Gifts & Favors", icon: "🎁", offset: 3 },
  ],
  "milestone-birthday": [
    { title: "Ask guests to bring a story instead of a gift", section: "Tribute & Toasts", icon: "🥂", offset: 21 },
    { title: "Cap the speeches at three, two minutes each", section: "Tribute & Toasts", icon: "🥂", offset: 5 },
    { title: "Print a photo from each decade", section: "Decor & Ambience", icon: "🎈", offset: 10 },
    { title: "Arrange transport home for anyone who needs it", section: "Logistics & Setup", icon: "🧭", offset: 3 },
  ],
  wedding: [
    { title: "Build a day-of contact sheet for every vendor", section: "Vendors", icon: "🤝", offset: 5 },
    { title: "Assign someone to hold rings, licence, and cards", section: "Ceremony", icon: "💒", offset: 3 },
    { title: "Plan a private 10 minutes for just the two of you", section: "Reception", icon: "🥂", offset: 14 },
    { title: "Make sure the couple actually eats", section: "Reception", icon: "🥂", offset: 7 },
    { title: "Confirm the end-of-night breakdown crew", section: "Logistics & Setup", icon: "🧭", offset: 7 },
    { title: "Pack an overnight bag for the wedding night", section: "Attire & Rings", icon: "👗", offset: 2 },
  ],
  engagement: [
    { title: "Introduce the two families before the day", section: "Guests & Invites", icon: "💌", offset: 14 },
    { title: "Have the proposal photos or video ready to show", section: "The Moment", icon: "💫", offset: 3 },
  ],
  "bridal-shower": [
    { title: "Keep the whole thing under three hours", section: "Games & Traditions", icon: "🎀", offset: 14 },
    { title: "Ask the bride which games she'd hate", section: "Games & Traditions", icon: "🎀", offset: 20 },
    { title: "Arrange how the gifts get home", section: "Gifts & Favors", icon: "🎁", offset: 3 },
  ],
  bachelorette: [
    { title: "Confirm nobody is quietly going into debt for this", section: "Trip Basics", icon: "🗺️", notes: "Ask privately. Offer a cheaper version.", offset: 60 },
    { title: "Share the full itinerary and costs in writing", section: "Itinerary", icon: "📅", offset: 30 },
    { title: "Agree on quiet hours and the sleeping plan", section: "Trip Basics", icon: "🗺️", offset: 14 },
    { title: "Pick a group meeting point in case phones die", section: "Itinerary", icon: "📅", offset: 3 },
  ],
  "baby-shower": [
    { title: "Keep it to two hours — they're tired", section: "Games & Traditions", icon: "🧸", offset: 14 },
    { title: "Ask everyone to bring a book instead of a card", section: "Gifts & Favors", icon: "🎁", notes: "Builds the baby's library and skips the card pile.", offset: 21 },
    { title: "Have a chair with back support ready", section: "Logistics & Setup", icon: "🧭", offset: 2 },
    { title: "Set up a meal-train signup for after the birth", section: "Gifts & Favors", icon: "🎁", offset: 7 },
  ],
  anniversary: [
    { title: "Write down a memory from each year", section: "The Plan", icon: "💝", offset: 14 },
    { title: "Play the first-dance song", section: "Decor & Ambience", icon: "🎈", offset: 2 },
  ],
  housewarming: [
    { title: "Put a coaster on every surface you care about", section: "Home Prep", icon: "🔧", offset: 1 },
    { title: "Decide the shoes-on or shoes-off rule and say it", section: "Home Prep", icon: "🔧", offset: 2 },
    { title: "Know where your circuit breaker and water shutoff are", section: "Home Prep", icon: "🔧", offset: 3 },
    { title: "Warn the neighbors about the noise", section: "Logistics & Setup", icon: "🧭", offset: 3 },
  ],
  "dinner-party": [
    { title: "Cook one dish you've made before, not three new ones", section: "The Menu", icon: "👨‍🍳", offset: 10 },
    { title: "Clean as you cook so the kitchen isn't a disaster", section: "The Menu", icon: "👨‍🍳", offset: 0 },
    { title: "Put out something to nibble the second people arrive", section: "The Table", icon: "🕯️", offset: 1 },
    { title: "Decide when you'll sit down and hold to it", section: "Day-Of Timeline", icon: "⏱️", offset: 2 },
  ],
  brunch: [
    { title: "Prep the coffee station the night before", section: "Food & Drink", icon: "🍽️", offset: 1 },
    { title: "Make one thing hot and everything else room temperature", section: "Food & Drink", icon: "🍽️", offset: 5 },
  ],
  bbq: [
    { title: "Start the charcoal 45 minutes before you want to cook", section: "Grill Station", icon: "🔥", offset: 0 },
    { title: "Keep raw and cooked meat on separate platters", section: "Grill Station", icon: "🔥", notes: "The single most common cookout mistake.", offset: 1 },
    { title: "Put a second cooler of just water and soda outside", section: "Food & Drink", icon: "🍽️", offset: 1 },
    { title: "Check the fire extinguisher works", section: "Grill Station", icon: "🔥", offset: 3 },
  ],
  "game-night": [
    { title: "Have a game that works if two more people show up", section: "The Games", icon: "🎲", offset: 3 },
    { title: "Agree the last game starts by a set time", section: "The Games", icon: "🎲", offset: 1 },
  ],
  "holiday-dinner": [
    { title: "Write the oven schedule on paper and tape it up", section: "Food & Drink", icon: "🍽️", offset: 2 },
    { title: "Ask someone else to bring dessert", section: "Food & Drink", icon: "🍽️", offset: 14 },
    { title: "Have a plan if the family argument starts", section: "Traditions", icon: "🕯️", offset: 5 },
    { title: "Set the table the night before", section: "Logistics & Setup", icon: "🧭", offset: 1 },
  ],
  diwali: [
    { title: "Check which relatives are visiting on which day", section: "Guests & Invites", icon: "💌", offset: 14 },
    { title: "Keep spare sweet boxes for unexpected visitors", section: "Sweets & Gifting", icon: "🍬", notes: "Someone always shows up unannounced.", offset: 5 },
    { title: "Charge the phone — the photos start early", section: "Photos & Memories", icon: "📸", offset: 1 },
    { title: "Keep the diyas away from curtains and dupattas", section: "Fireworks & Safety", icon: "✨", offset: 1 },
  ],
  "new-year": [
    { title: "Set every clock in the house to the same time", section: "The Countdown", icon: "🎆", offset: 1 },
    { title: "Assign someone to keep an eye on the countdown", section: "The Countdown", icon: "🎆", offset: 1 },
    { title: "Have breakfast food ready for whoever stays over", section: "Food & Drink", icon: "🍽️", offset: 2 },
  ],
  graduation: [
    { title: "Ask the grad who they want there", section: "Guests & Invites", icon: "💌", offset: 40 },
    { title: "Have the cap and gown photos taken before the party", section: "Photos & Memories", icon: "📸", offset: 3 },
  ],
  farewell: [
    { title: "Collect everyone's address before they scatter", section: "The Send-off", icon: "💌", offset: 0 },
    { title: "Keep the gift small — they have a luggage limit", section: "Gifts & Favors", icon: "🎁", offset: 14 },
  ],
  puja: [
    { title: "Ask the pandit how long it will actually run", section: "Rituals", icon: "🙏", offset: 14 },
    { title: "Keep chai going for anyone arriving late", section: "Food & Drink", icon: "🍽️", offset: 1 },
    { title: "Arrange chairs for elders who can't sit on the floor", section: "Rituals", icon: "🙏", offset: 3 },
  ],
  reunion: [
    { title: "Print name tags with which branch of the family", section: "Coordination", icon: "📇", offset: 7 },
    { title: "Plan something for teenagers specifically", section: "Entertainment", icon: "🎲", offset: 21 },
    { title: "Collect everyone's updated contact details", section: "Coordination", icon: "📇", offset: 0 },
  ],
  picnic: [
    { title: "Freeze water bottles to double as ice packs", section: "Pack List", icon: "🧺", offset: 1 },
    { title: "Bring more napkins than seems reasonable", section: "Pack List", icon: "🧺", offset: 1 },
    { title: "Check sunset time so you're not packing in the dark", section: "Location", icon: "📍", offset: 3 },
  ],
  "movie-night": [
    { title: "Agree on the film before people arrive", section: "The Screening", icon: "🍿", notes: "Forty minutes of scrolling ruins the night.", offset: 2 },
    { title: "Pause once for a snack refill", section: "The Screening", icon: "🍿", offset: 0 },
  ],
  trip: [
    { title: "Screenshot every booking confirmation", section: "Packing & Prep", icon: "🎒", offset: 3 },
    { title: "Check what the weather actually does there this month", section: "Itinerary", icon: "📅", offset: 21 },
    { title: "Leave the first evening completely unplanned", section: "Itinerary", icon: "📅", offset: 30 },
    { title: "Photograph your passport and cards, store offline", section: "Packing & Prep", icon: "🎒", offset: 5 },
  ],
  "first-birthday": [
    { title: "Do the cake smash early, before the meltdown", section: "Baby's Day", icon: "🍰", offset: 3 },
    { title: "Ask guests not to pass the baby around", section: "Baby's Day", icon: "🍰", offset: 7 },
    { title: "Remember this party is mostly for the parents", section: "Baby's Day", icon: "🍰", offset: 14 },
  ],
  retirement: [
    { title: "Ask them if they want a speech or would hate one", section: "The Tribute", icon: "🏆", offset: 21 },
    { title: "Invite the people they worked with years ago", section: "Guests & Invites", icon: "💌", offset: 30 },
  ],
  potluck: [
    { title: "Bring a spare dish in case someone flakes", section: "Dish Assignments", icon: "🥘", offset: 2 },
    { title: "Clear fridge space before people arrive", section: "Logistics & Setup", icon: "🧭", offset: 1 },
    { title: "Set the buffet away from the wall so both sides work", section: "Logistics & Setup", icon: "🧭", offset: 1 },
  ],
  custom: [],
};

const SEASONAL: { months: number[]; ideas: Idea[] }[] = [
  {
    months: [5, 6, 7, 8],
    ideas: [
      { title: "Shade and a cooling plan for a hot day", section: "Logistics & Setup", icon: "🧭", offset: 7 },
      { title: "Buy twice the ice you think you need", section: "Food & Drink", icon: "🍽️", offset: 1 },
      { title: "Bug spray and citronella near the seating", section: "Logistics & Setup", icon: "🧭", offset: 3 },
    ],
  },
  {
    months: [11, 0, 1],
    ideas: [
      { title: "Somewhere to put wet coats and boots", section: "Logistics & Setup", icon: "🧭", offset: 3 },
      { title: "Outdoor heaters or blankets if anyone is outside", section: "Logistics & Setup", icon: "🧭", offset: 7 },
      { title: "Salt the walkway and light the path", section: "Logistics & Setup", icon: "🧭", offset: 1 },
    ],
  },
  {
    months: [2, 3, 4, 9, 10],
    ideas: [
      { title: "Check the forecast and set a rain-or-shine call", section: "Logistics & Setup", icon: "🧭", offset: 3 },
    ],
  },
];

/* ---------- the engine ---------- */

export function daysUntil(date: string | null, today = new Date()): number | null {
  if (!date) return null;
  const target = new Date(date + "T00:00:00");
  if (Number.isNaN(target.getTime())) return null;
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((target.getTime() - start.getTime()) / 86_400_000);
}

export interface SuggestInput {
  event: EventRow;
  sections: SectionWithTasks[];
  guests: GuestRow[];
  baskets: BasketRow[];
  dismissed: string[];
  today?: Date;
}

export function buildSuggestions({
  event,
  sections,
  guests,
  baskets,
  dismissed,
  today = new Date(),
}: SuggestInput): Suggestion[] {
  const out: Suggestion[] = [];
  const skip = new Set(dismissed);
  const existingTasks = new Set(sections.flatMap((s) => s.tasks.map((t) => norm(t.title))));
  const existingBaskets = new Set(baskets.map((b) => norm(b.name)));
  const days = daysUntil(event.date, today);
  const allTasks = sections.flatMap((s) => s.tasks);
  const openTasks = allTasks.filter((t) => !t.done);
  const headcount = guests.reduce((n, g) => n + (g.rsvp === "no" ? 0 : g.party_size), 0);
  const target = event.guest_target ?? 0;

  const push = (s: Suggestion) => {
    if (skip.has(s.key)) return;
    if (s.kind === "task" && existingTasks.has(norm(s.title))) return;
    if (s.kind === "basket" && s.basketKey && existingBaskets.has(norm(s.title))) return;
    out.push(s);
  };

  const idea = (i: Idea, reason: string, tone: SuggestionTone = "idea") =>
    push({
      key: `idea:${norm(i.title)}`,
      kind: "task",
      title: i.title,
      reason,
      tone,
      sectionTitle: i.section,
      sectionIcon: i.icon,
      notes: i.notes,
      offset: i.offset,
    });

  /* --- time pressure --- */
  if (days !== null) {
    if (days < 0) {
      push({
        key: "tip:after",
        kind: "task",
        title: "Send thank-you messages",
        reason: `${event.title} has passed — close it out while it's fresh.`,
        tone: "gap",
        sectionTitle: "Photos & Memories",
        sectionIcon: "📸",
        offset: -1,
      });
      push({
        key: "tip:wrap",
        kind: "tip",
        title: "Mark this event as done",
        reason: "Note what worked and what you'd change before you forget it.",
        tone: "idea",
      });
    } else if (days <= 3 && openTasks.length > 0) {
      push({
        key: "tip:crunch",
        kind: "tip",
        title: `${openTasks.length} open ${openTasks.length === 1 ? "item" : "items"} with ${days === 0 ? "today" : `${days} day${days === 1 ? "" : "s"}`} to go`,
        reason: "Anything that isn't done by now either gets delegated, bought ready-made, or dropped. Pick which for each.",
        tone: "urgent",
      });
    } else if (days <= 10 && openTasks.length > 8) {
      push({
        key: "tip:pace",
        kind: "tip",
        title: `${openTasks.length} items left and ${days} days to do them`,
        reason: "Sort by due date and knock out anything that needs ordering or delivery first.",
        tone: "urgent",
      });
    }

    const overdue = openTasks.filter((t) => t.due_date && daysUntil(t.due_date, today)! < 0);
    if (overdue.length > 0) {
      push({
        key: "tip:overdue",
        kind: "tip",
        title: `${overdue.length} ${overdue.length === 1 ? "item is" : "items are"} past their due date`,
        reason: `Starting with "${overdue[0].title}". Re-date them or clear them out.`,
        tone: "urgent",
      });
    }
  } else {
    push({
      key: "tip:nodate",
      kind: "tip",
      title: "Set a date",
      reason: "Every due date, reminder, and countdown in this plan keys off it.",
      tone: "urgent",
    });
  }

  /* --- gaps --- */
  if (guests.length === 0) {
    push({
      key: "gap:guests",
      kind: "tip",
      title: "No guests on the list yet",
      reason: "Add them in the Guests tab to track RSVPs, headcount, and dietary needs.",
      tone: "gap",
    });
  } else if (days !== null && days <= 7) {
    const pending = guests.filter((g) => g.rsvp === "pending");
    if (pending.length > 0) {
      push({
        key: "gap:rsvp",
        kind: "tip",
        title: `${pending.length} ${pending.length === 1 ? "guest hasn't" : "guests haven't"} responded`,
        reason: "Message them directly — you need the number before the final shop.",
        tone: "urgent",
      });
    }
  }

  if (target > 0 && guests.length > 0 && headcount < target * 0.6) {
    push({
      key: "gap:headcount",
      kind: "tip",
      title: `${headcount} confirmed against a target of ${target}`,
      reason: "Either invite another round or scale the food and rentals down to what you actually have.",
      tone: "gap",
    });
  }

  const dietary = guests.filter((g) => g.dietary && g.dietary.trim());
  if (dietary.length > 0) {
    push({
      key: "gap:dietary",
      kind: "task",
      title: "Build a dish for every dietary need on the list",
      reason: `${dietary.length} ${dietary.length === 1 ? "guest has" : "guests have"} noted something: ${dietary
        .slice(0, 3)
        .map((g) => g.dietary)
        .join(", ")}${dietary.length > 3 ? "…" : ""}`,
      tone: "gap",
      sectionTitle: "Food & Drink",
      sectionIcon: "🍽️",
      offset: 10,
    });
  }

  if (baskets.length === 0) {
    const preset = basketsForType(event.type)[0];
    if (preset) {
      push({
        key: `basket:${preset.key}`,
        kind: "basket",
        title: preset.name,
        reason: `${preset.blurb} Around $${preset.budget} to put together.`,
        tone: "gap",
        basketKey: preset.key,
      });
    }
  } else {
    for (const preset of basketsForType(event.type).slice(0, 4)) {
      push({
        key: `basket:${preset.key}`,
        kind: "basket",
        title: preset.name,
        reason: `${preset.blurb} Around $${preset.budget}.`,
        tone: "idea",
        basketKey: preset.key,
      });
    }
  }

  /* --- scale --- */
  const scale = target || headcount;
  if (scale >= 30) {
    idea(
      { title: "Rent extra chairs, tables, and linens", section: "Logistics & Setup", icon: "🧭", offset: 21 },
      `${scale} people won't fit on what you own.`,
      "gap",
    );
    idea(
      { title: "Set up a self-serve drink station", section: "Food & Drink", icon: "🍽️", offset: 5 },
      "At this size you can't be pouring drinks all night.",
      "gap",
    );
    idea(
      { title: "Stock the bathroom for a crowd", section: "Logistics & Setup", icon: "🧭", notes: "Spare toilet paper visible, extra hand towels, a small bin.", offset: 2 },
      `${scale} guests is a lot of bathroom trips.`,
    );
    if (scale >= 50) {
      idea(
        { title: "Get help serving and clearing", section: "Logistics & Setup", icon: "🧭", offset: 21 },
        "Past 50 guests, hosting alone stops being possible.",
        "gap",
      );
    }
  } else if (scale > 0 && scale <= 8) {
    idea(
      { title: "One table, everyone seated together", section: "Logistics & Setup", icon: "🧭", offset: 3 },
      "Small group — a single shared table beats scattered seating.",
    );
  }

  /* --- budget --- */
  if (!event.budget) {
    push({
      key: "gap:budget",
      kind: "tip",
      title: "No budget set",
      reason: "Set one in event settings and the Budget tab will track estimates against it as you plan.",
      tone: "gap",
    });
  } else {
    const est = allTasks.reduce((n, t) => n + (t.cost_actual ?? t.cost_estimate ?? 0), 0);
    if (est > event.budget) {
      push({
        key: "tip:overbudget",
        kind: "tip",
        title: `Estimates are $${Math.round(est - event.budget)} over budget`,
        reason: `$${Math.round(est)} planned against $${Math.round(event.budget)}. Decor and favors are usually the easiest places to cut.`,
        tone: "urgent",
      });
    }
    if (scale > 0) {
      const perHead = event.budget / scale;
      if (perHead < 15) {
        push({
          key: "tip:perhead",
          kind: "tip",
          title: `About $${perHead.toFixed(0)} per guest`,
          reason: "Tight but doable: cook rather than cater, make it a potluck, or shorten it to drinks and snacks.",
          tone: "idea",
        });
      }
    }
  }

  /* --- day of week --- */
  if (event.date) {
    const dow = new Date(event.date + "T00:00:00").getDay();
    if (dow === 0) {
      idea(
        { title: "End early — it's a Sunday", section: "Day-Of Timeline", icon: "⏱️", offset: 5 },
        "People have work in the morning. Set an end time on the invite.",
      );
    } else if (dow === 5 || dow === 6) {
      idea(
        { title: "Plan for people arriving late and staying long", section: "Day-Of Timeline", icon: "⏱️", offset: 5 },
        "Weekend events run over. Have late-night food and a wind-down plan.",
      );
    }

    const month = new Date(event.date + "T00:00:00").getMonth();
    const season = SEASONAL.find((s) => s.months.includes(month));
    if (season) {
      for (const i of season.ideas) idea(i, "Based on the time of year you're hosting.");
    }
  }

  /* --- type-specific and generic ideas --- */
  for (const i of IDEA_BANK[event.type] ?? []) {
    idea(i, `Commonly forgotten for a ${(event.type || "event").replace(/-/g, " ")}.`);
  }
  for (const i of GENERIC_IDEAS) {
    idea(i, "Small thing that makes hosting easier.");
  }

  const order: Record<SuggestionTone, number> = { urgent: 0, gap: 1, idea: 2 };
  return out.sort((a, b) => order[a.tone] - order[b.tone]);
}

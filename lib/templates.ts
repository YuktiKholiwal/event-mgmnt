import type { Priority } from "./types";

export interface TaskTemplate {
  title: string;
  notes?: string;
  cost?: number;
  offset?: number; // days before the event; negative = after
  priority?: Priority;
}

export interface SectionTemplate {
  title: string;
  icon: string;
  tasks: TaskTemplate[];
}

export interface EventTemplate {
  key: string;
  label: string;
  emoji: string;
  blurb: string;
  category: string;
  defaultGuests: number;
  sections: SectionTemplate[];
}

const sec = (title: string, icon: string, tasks: TaskTemplate[]): SectionTemplate => ({ title, icon, tasks });

type Pack = (add?: TaskTemplate[]) => SectionTemplate;
const pack = (title: string, icon: string, base: TaskTemplate[]): Pack =>
  (add: TaskTemplate[] = []) => ({ title, icon, tasks: [...base, ...add] });

/* ---------- reusable packs ---------- */

const invites = pack("Guests & Invites", "💌", [
  { title: "Draft the guest list", offset: 30, priority: "high" },
  { title: "Lock the headcount", notes: "Drives food, seating and budget for everything else.", offset: 26, priority: "high" },
  { title: "Pick an invite style", notes: "Digital, text thread, or printed cards.", offset: 24 },
  { title: "Send invitations", offset: 21, priority: "high" },
  { title: "Track RSVPs", offset: 10 },
  { title: "Nudge the non-responders", offset: 5 },
  { title: "Share address, parking and timing", offset: 3 },
]);

const food = pack("Food & Drink", "🍽️", [
  { title: "Decide: cook, cater, or potluck", offset: 21, priority: "high" },
  { title: "Plan the menu", offset: 18, priority: "high" },
  { title: "Collect allergies and dietary needs", notes: "Ask on the invite so nobody is an afterthought.", offset: 14 },
  { title: "Plan drinks (and a good non-alcoholic option)", offset: 10 },
  { title: "Build the grocery list", offset: 7 },
  { title: "Plates, cups, napkins, cutlery, serving bowls", offset: 6 },
  { title: "Buy drinks and ice", offset: 2 },
  { title: "Cook the make-ahead dishes", offset: 1 },
]);

const decor = pack("Decor & Ambience", "🎈", [
  { title: "Pick a color palette or theme", offset: 25 },
  { title: "Order decor: banners, balloons, table settings", offset: 14 },
  { title: "Lighting plan: string lights, candles, lamps", offset: 7 },
  { title: "Flowers or centerpieces", offset: 3 },
  { title: "Build the music playlist", notes: "Arrival, dinner, and late-night should feel different.", offset: 5 },
  { title: "Entry moment: sign, wreath, or welcome drink", offset: 5 },
]);

const gifts = pack("Gifts & Favors", "🎁", [
  { title: "Decide the gift plan", notes: "Gifts expected? Registry? Or 'your presence is the present'?", offset: 21 },
  { title: "Assemble gift baskets", notes: "Build them in the Gift Baskets tab.", offset: 12, priority: "high" },
  { title: "Wrapping paper, ribbon, gift tags, cards", offset: 7 },
  { title: "Party favors for guests", offset: 10 },
  { title: "Set up a gift table", offset: 1 },
  { title: "Write thank-you notes", offset: -4 },
]);

const logistics = pack("Logistics & Setup", "🧭", [
  { title: "Confirm the venue or prep the space", offset: 20, priority: "high" },
  { title: "Seating and table layout", offset: 7 },
  { title: "Rentals: chairs, tables, linens", offset: 14 },
  { title: "Parking and directions plan", offset: 5 },
  { title: "Deep clean before, cleanup kit for after", offset: 2 },
  { title: "Weather / backup plan", offset: 4 },
  { title: "Trash bags, recycling, and a coat spot", offset: 2 },
]);

const timeline = pack("Day-Of Timeline", "⏱️", [
  { title: "Morning: deliveries and setup", offset: 0, priority: "high" },
  { title: "3 hours out: food prep, chill the drinks", offset: 0 },
  { title: "1 hour out: decor final pass, music on, lights set", offset: 0 },
  { title: "Doors: greet guests, hand out first drinks", offset: 0 },
  { title: "The main moment (cake, toast, gifts)", offset: 0, priority: "high" },
  { title: "Wind-down: leftovers packed, cleanup crew", offset: 0 },
]);

const memories = pack("Photos & Memories", "📸", [
  { title: "Assign a photographer (or hire one)", offset: 14 },
  { title: "Write a must-have shot list", offset: 5 },
  { title: "Photo backdrop and props", offset: 7 },
  { title: "Guest book or message jar", offset: 10 },
  { title: "Share the album with everyone", offset: -5 },
]);

const budget = pack("Budget & Shopping", "💸", [
  { title: "Set the total budget and split it by category", offset: 30, priority: "high" },
  { title: "Shopping trip 1: non-perishables and supplies", offset: 7 },
  { title: "Shopping trip 2: fresh food and flowers", offset: 1 },
  { title: "Track receipts and who paid for what", offset: 0 },
]);

const entertainment = pack("Entertainment", "🎲", [
  { title: "Plan the activities and games", offset: 14 },
  { title: "Buy supplies and small prizes", offset: 7 },
  { title: "Icebreaker for the awkward first 30 minutes", offset: 5 },
  { title: "Decide who runs each activity", offset: 3 },
]);

/* ---------- the catalog ---------- */

export const EVENT_TEMPLATES: EventTemplate[] = [
  {
    key: "birthday",
    label: "Birthday Party",
    emoji: "🎂",
    blurb: "Cake, people you like, and a room that feels like a celebration.",
    category: "Celebrations",
    defaultGuests: 20,
    sections: [
      invites(),
      food([
        { title: "Order the cake", notes: "Confirm flavor, size, and the exact spelling of the name.", offset: 14, priority: "high" },
        { title: "Candles, lighter, cake knife, serving plates", offset: 5 },
        { title: "Signature drink for the night", offset: 7 },
      ]),
      decor([
        { title: "Balloon numbers for the age", offset: 10 },
        { title: "Birthday banner and photo wall", offset: 10 },
      ]),
      gifts(),
      entertainment([{ title: "Plan the cake + song moment", offset: 3, priority: "high" }]),
      memories(),
      logistics(),
      budget(),
      timeline(),
    ],
  },
  {
    key: "kids-birthday",
    label: "Kids' Birthday",
    emoji: "🧁",
    blurb: "Two hours of joyful chaos, planned down to the goodie bag.",
    category: "Celebrations",
    defaultGuests: 15,
    sections: [
      invites([{ title: "Ask parents to RSVP with allergies", offset: 14, priority: "high" }]),
      sec("Kids' Zone", "🧸", [
        { title: "Pick the theme the kid actually wants", offset: 30, priority: "high" },
        { title: "Set up 3 activity stations", notes: "Kids rotate; nothing lasts more than 20 minutes.", offset: 10 },
        { title: "Craft or decorating table", offset: 10 },
        { title: "Piñata, prizes, and a safe swinging area", offset: 10 },
        { title: "Face painting or a character visit", offset: 21 },
        { title: "Quiet corner for overwhelmed kids", offset: 3 },
        { title: "Goodie bags", offset: 7 },
        { title: "First-aid kit and wipes within reach", offset: 2, priority: "high" },
      ]),
      food([
        { title: "Kid-friendly snacks in small portions", offset: 7 },
        { title: "Coffee and real food for the parents", offset: 7 },
        { title: "Order the themed cake", offset: 14, priority: "high" },
        { title: "Juice boxes, water, and a spill plan", offset: 3 },
      ]),
      decor([{ title: "Themed tableware and balloon arch", offset: 12 }]),
      gifts([{ title: "Goodie bag fillers that aren't junk", offset: 10 }]),
      memories(),
      logistics([{ title: "Kid-proof the space: cords, corners, breakables", offset: 2, priority: "high" }]),
      budget(),
      timeline(),
    ],
  },
  {
    key: "milestone-birthday",
    label: "Milestone Birthday",
    emoji: "🎉",
    blurb: "30, 40, 50 — the one that deserves a speech and a slideshow.",
    category: "Celebrations",
    defaultGuests: 40,
    sections: [
      invites([{ title: "Coordinate the surprise (if it is one)", offset: 30, priority: "high" }]),
      sec("Tribute & Toasts", "🥂", [
        { title: "Collect photos from friends and family", offset: 30 },
        { title: "Build the slideshow or video montage", offset: 10, priority: "high" },
        { title: "Line up the speakers and set an order", offset: 7 },
        { title: "Memory jar or guest note cards", offset: 10 },
        { title: "Ask far-away friends for video messages", offset: 21 },
        { title: "Test the AV: screen, sound, cables", offset: 1, priority: "high" },
      ]),
      food([{ title: "Book the caterer or restaurant", offset: 45, priority: "high" }, { title: "Champagne for the toast", offset: 7 }]),
      decor([{ title: "Photo timeline of their life on a wall", offset: 7 }]),
      gifts([{ title: "Group gift: collect contributions", offset: 21 }]),
      entertainment([{ title: "Book a DJ or live music", offset: 45 }]),
      memories(),
      logistics(),
      budget(),
      timeline(),
    ],
  },
  {
    key: "wedding",
    label: "Wedding",
    emoji: "💍",
    blurb: "The big one. Long runway, many vendors, one perfect day.",
    category: "Milestones",
    defaultGuests: 100,
    sections: [
      sec("Foundations", "📋", [
        { title: "Set the date and the budget", offset: 365, priority: "high" },
        { title: "Book the venue", offset: 330, priority: "high" },
        { title: "Draft the guest list with both families", offset: 320, priority: "high" },
        { title: "Hire a planner or day-of coordinator", offset: 300 },
        { title: "Book officiant", offset: 240, priority: "high" },
        { title: "Marriage license", offset: 30, priority: "high" },
        { title: "Wedding insurance", offset: 180 },
      ]),
      sec("Vendors", "🤝", [
        { title: "Photographer and videographer", offset: 300, priority: "high" },
        { title: "Caterer and tasting", offset: 270, priority: "high" },
        { title: "Florist", offset: 210 },
        { title: "Cake or dessert table", offset: 180 },
        { title: "Band or DJ", offset: 240, priority: "high" },
        { title: "Hair and makeup trial", offset: 120 },
        { title: "Transport for the couple and guests", offset: 90 },
        { title: "Confirm every vendor's arrival time", offset: 7, priority: "high" },
      ]),
      sec("Attire & Rings", "👗", [
        { title: "Order the dress / suit", offset: 270, priority: "high" },
        { title: "Fittings and alterations", offset: 60 },
        { title: "Wedding party outfits", offset: 150 },
        { title: "Rings sized and picked up", offset: 45, priority: "high" },
        { title: "Shoes broken in, accessories, something blue", offset: 30 },
      ]),
      sec("Ceremony", "💒", [
        { title: "Write or choose the vows", offset: 60, priority: "high" },
        { title: "Processional order and rehearsal", offset: 14 },
        { title: "Readings and readers", offset: 45 },
        { title: "Ceremony music", offset: 60 },
        { title: "Rehearsal dinner", offset: 60 },
      ]),
      sec("Reception", "🥂", [
        { title: "Seating chart and place cards", offset: 21, priority: "high" },
        { title: "Timeline: entrance, dances, toasts, cake", offset: 30 },
        { title: "Toast order and brief the speakers", offset: 14 },
        { title: "First dance song and any choreography", offset: 60 },
        { title: "Bar plan and signature cocktails", offset: 45 },
        { title: "Late-night snack", offset: 30 },
      ]),
      invites([
        { title: "Save-the-dates", offset: 240, priority: "high" },
        { title: "Build the wedding website", offset: 200 },
        { title: "Hotel block for out-of-town guests", offset: 180 },
        { title: "Final headcount to the caterer", offset: 10, priority: "high" },
      ]),
      gifts([
        { title: "Set up the registry", offset: 210, priority: "high" },
        { title: "Welcome baskets for hotel guests", offset: 21 },
        { title: "Gifts for the wedding party and parents", offset: 30 },
      ]),
      memories([{ title: "Family photo list with names", offset: 14, priority: "high" }]),
      logistics([{ title: "Emergency kit: sewing, stain pen, meds, snacks", offset: 3 }]),
      budget(),
      timeline(),
    ],
  },
  {
    key: "engagement",
    label: "Engagement Party",
    emoji: "💐",
    blurb: "The first celebration — both families in one room.",
    category: "Milestones",
    defaultGuests: 40,
    sections: [
      invites([{ title: "Coordinate both families' guest lists", offset: 30, priority: "high" }]),
      food([{ title: "Champagne toast setup", offset: 5 }, { title: "Grazing table or passed appetizers", offset: 14 }]),
      decor([{ title: "Engagement photo display", offset: 7 }]),
      sec("The Moment", "💫", [
        { title: "Toast: who speaks and in what order", offset: 7, priority: "high" },
        { title: "Share the proposal story", offset: 3 },
        { title: "Ring photo moment", offset: 1 },
        { title: "Guest advice cards for the couple", offset: 10 },
      ]),
      gifts(),
      memories(),
      logistics(),
      budget(),
      timeline(),
    ],
  },
  {
    key: "bridal-shower",
    label: "Bridal Shower",
    emoji: "👰",
    blurb: "Brunch, games, and gifts for the bride.",
    category: "Milestones",
    defaultGuests: 20,
    sections: [
      invites([{ title: "Confirm the guest list with the bride", offset: 30, priority: "high" }]),
      food([{ title: "Brunch menu or tea service", offset: 14 }, { title: "Mimosa or mocktail bar", offset: 7 }]),
      sec("Games & Traditions", "🎀", [
        { title: "Pick 3 games (and skip the cringe ones)", offset: 14 },
        { title: "Prizes for game winners", offset: 7 },
        { title: "Advice cards for the bride", offset: 10 },
        { title: "Ribbon bouquet for the rehearsal", offset: 3 },
        { title: "Recipe cards from each guest", offset: 21 },
      ]),
      decor([{ title: "Floral, pastel, or theme decor", offset: 12 }]),
      gifts([{ title: "Share the registry with guests", offset: 21, priority: "high" }, { title: "Gift-opening order and a list-keeper", offset: 2 }]),
      memories(),
      logistics(),
      budget(),
      timeline(),
    ],
  },
  {
    key: "bachelorette",
    label: "Bachelorette / Bachelor Trip",
    emoji: "🥂",
    blurb: "A weekend away with a group chat and a spreadsheet.",
    category: "Milestones",
    defaultGuests: 10,
    sections: [
      sec("Trip Basics", "🗺️", [
        { title: "Pick the destination and dates", offset: 90, priority: "high" },
        { title: "Set the per-person budget up front", notes: "Say the number out loud before anyone books.", offset: 85, priority: "high" },
        { title: "Book the house or hotel", offset: 75, priority: "high" },
        { title: "Everyone books travel", offset: 60 },
        { title: "Ground transport and airport runs", offset: 14 },
        { title: "Shared payment app for splitting costs", offset: 30 },
      ]),
      sec("Itinerary", "📅", [
        { title: "Dinner reservations for each night", offset: 45, priority: "high" },
        { title: "One big activity", offset: 45 },
        { title: "Leave a half-day unplanned", offset: 30 },
        { title: "Night-out plan and backup", offset: 21 },
        { title: "Recovery brunch on the last day", offset: 21 },
      ]),
      food([{ title: "Grocery run for the house", offset: 1 }, { title: "Welcome drinks and snacks on arrival", offset: 2 }]),
      gifts([{ title: "Matching shirts, sashes, or hats", offset: 21 }, { title: "Welcome bags for the room", offset: 10 }]),
      entertainment([{ title: "Group games and a playlist", offset: 7 }]),
      memories([{ title: "Disposable cameras or a shared album", offset: 10 }]),
      budget(),
    ],
  },
  {
    key: "baby-shower",
    label: "Baby Shower",
    emoji: "🍼",
    blurb: "Soft, sweet, and stocked with everything they'll need.",
    category: "Milestones",
    defaultGuests: 25,
    sections: [
      invites([{ title: "Confirm the guest list with the parents-to-be", offset: 35, priority: "high" }]),
      food([{ title: "Menu that's safe for pregnancy", notes: "No raw fish, soft cheese, or deli meat.", offset: 14, priority: "high" }, { title: "Mocktail bar", offset: 7 }]),
      sec("Games & Traditions", "🧸", [
        { title: "Pick 2-3 games", offset: 14 },
        { title: "Guess the due date and baby weight board", offset: 10 },
        { title: "Wish cards for the baby", offset: 10 },
        { title: "Decorate-a-onesie station", offset: 12 },
        { title: "Diaper raffle", offset: 14 },
      ]),
      decor([{ title: "Theme decor and a balloon backdrop", offset: 12 }]),
      gifts([
        { title: "Share the registry", offset: 25, priority: "high" },
        { title: "Assign a gift-list keeper for thank-yous", offset: 2, priority: "high" },
        { title: "Build the new-parent care basket", offset: 12 },
        { title: "Plan how gifts get to their house", offset: 3 },
      ]),
      memories(),
      logistics([{ title: "Comfortable seat of honor for the guest of honor", offset: 1 }]),
      budget(),
      timeline(),
    ],
  },
  {
    key: "anniversary",
    label: "Anniversary",
    emoji: "💞",
    blurb: "Whether it's dinner for two or a vow renewal for fifty.",
    category: "Milestones",
    defaultGuests: 2,
    sections: [
      sec("The Plan", "💝", [
        { title: "Decide the shape: intimate dinner or a party", offset: 45, priority: "high" },
        { title: "Book the restaurant or venue", offset: 40, priority: "high" },
        { title: "Traditional gift for the year", notes: "Paper, cotton, wood, silver, gold — look up the year.", offset: 30 },
        { title: "Recreate a detail from the wedding day", offset: 21 },
        { title: "Write the card or letter", offset: 7, priority: "high" },
        { title: "Dig out the wedding photos and playlist", offset: 14 },
      ]),
      food([{ title: "Recreate the meal from the first date", offset: 10 }]),
      decor([{ title: "Candles and the flowers from the wedding", offset: 3 }]),
      gifts(),
      memories([{ title: "Photo book of the years together", offset: 21 }]),
      budget(),
    ],
  },
  {
    key: "housewarming",
    label: "Housewarming",
    emoji: "🏡",
    blurb: "Show off the new place without a half-unpacked box in frame.",
    category: "Gatherings",
    defaultGuests: 25,
    sections: [
      sec("Home Prep", "🔧", [
        { title: "Unpack or hide the last boxes", offset: 7, priority: "high" },
        { title: "Guest bathroom: soap, towels, toilet paper", offset: 2, priority: "high" },
        { title: "Decide which rooms are open for the tour", offset: 3 },
        { title: "Fix the small stuff: bulbs, wobbly shelf, that door", offset: 10 },
        { title: "Extra seating and coat space", offset: 5 },
        { title: "Tell the neighbors (or invite them)", offset: 7 },
      ]),
      invites(),
      food([{ title: "Easy grazing food, nothing that needs a table", offset: 10 }, { title: "Self-serve drink station", offset: 5 }]),
      decor([{ title: "Fresh flowers and a candle in each open room", offset: 1 }]),
      gifts([{ title: "Registry or a note that gifts aren't needed", offset: 14 }]),
      entertainment([{ title: "House tour route", offset: 2 }]),
      memories(),
      budget(),
      timeline(),
    ],
  },
  {
    key: "dinner-party",
    label: "Dinner Party",
    emoji: "🍽️",
    blurb: "One table, good food, conversation that runs late.",
    category: "Gatherings",
    defaultGuests: 8,
    sections: [
      sec("The Menu", "👨‍🍳", [
        { title: "Design the courses", notes: "One showpiece, everything else make-ahead.", offset: 14, priority: "high" },
        { title: "Check allergies and dietary needs", offset: 12, priority: "high" },
        { title: "Write a cooking timeline working backwards from serving", offset: 3, priority: "high" },
        { title: "Pick wine or drinks for each course", offset: 7 },
        { title: "Cheese, bread, or nibbles for arrivals", offset: 5 },
        { title: "Dessert (buy it if the mains are ambitious)", offset: 7 },
      ]),
      sec("The Table", "🕯️", [
        { title: "Set the table the night before", offset: 1 },
        { title: "Candles, low flowers, no tall centerpieces", offset: 2 },
        { title: "Seating plan for good conversation", offset: 1 },
        { title: "Glassware, serving dishes, and enough forks", offset: 3 },
        { title: "Dinner playlist, low and instrumental", offset: 2 },
      ]),
      invites([{ title: "Confirm the day before", offset: 1 }]),
      food(),
      memories(),
      budget(),
      timeline(),
    ],
  },
  {
    key: "brunch",
    label: "Brunch",
    emoji: "🥐",
    blurb: "Late morning, bottomless coffee, nobody in a rush.",
    category: "Gatherings",
    defaultGuests: 10,
    sections: [
      invites([{ title: "Set a start window, not a start time", offset: 7 }]),
      food([
        { title: "Sweet and savory in equal measure", offset: 7, priority: "high" },
        { title: "Coffee, tea, and juice station", offset: 5 },
        { title: "Mimosa or bloody mary bar", offset: 5 },
        { title: "Bake or prep the night before", offset: 1 },
        { title: "Fresh fruit and a green thing", offset: 1 },
      ]),
      decor([{ title: "Daylight setup: open the curtains, skip the candles", offset: 1 }]),
      logistics([{ title: "Serving platters and a warming plan", offset: 2 }]),
      budget(),
      timeline(),
    ],
  },
  {
    key: "bbq",
    label: "BBQ / Cookout",
    emoji: "🔥",
    blurb: "Backyard, smoke, and paper plates.",
    category: "Gatherings",
    defaultGuests: 25,
    sections: [
      sec("Grill Station", "🔥", [
        { title: "Propane or charcoal — check you have enough", offset: 3, priority: "high" },
        { title: "Clean the grill", offset: 2 },
        { title: "Marinate the meat", offset: 1, priority: "high" },
        { title: "Veggie and vegan options on a clean part of the grill", offset: 5 },
        { title: "Tongs, spatula, thermometer, foil", offset: 3 },
        { title: "Decide who mans the grill", offset: 5 },
      ]),
      invites(),
      food([
        { title: "Sides, salads, and buns", offset: 5 },
        { title: "Condiment tray", offset: 2 },
        { title: "Coolers and bags of ice", offset: 1, priority: "high" },
        { title: "Dessert: something that survives the heat", offset: 5 },
      ]),
      sec("Outdoor Setup", "🌳", [
        { title: "Shade: umbrellas or a canopy", offset: 7 },
        { title: "Bug spray and citronella", offset: 3 },
        { title: "Outdoor seating and folding tables", offset: 7 },
        { title: "Trash and recycling bins outside", offset: 2 },
        { title: "Rain backup plan", offset: 3, priority: "high" },
        { title: "Yard mowed and cleaned up", offset: 2 },
      ]),
      entertainment([{ title: "Lawn games: cornhole, ladder toss, badminton", offset: 7 }, { title: "Outdoor speaker charged", offset: 1 }]),
      memories(),
      budget(),
      timeline(),
    ],
  },
  {
    key: "game-night",
    label: "Game Night",
    emoji: "🎲",
    blurb: "Snacks, a good table, and one game that runs too long.",
    category: "Gatherings",
    defaultGuests: 8,
    sections: [
      sec("The Games", "🎲", [
        { title: "Pick games that fit the group size", offset: 7, priority: "high" },
        { title: "One quick warm-up, one long main game", offset: 7 },
        { title: "Learn the rules before people arrive", offset: 2, priority: "high" },
        { title: "Check every box has all its pieces", offset: 3 },
        { title: "Score pad, pencils, timer, spare dice", offset: 2 },
        { title: "Team-based backup for a big turnout", offset: 3 },
      ]),
      invites([{ title: "Confirm the count — it decides the games", offset: 3, priority: "high" }]),
      food([{ title: "Snacks that don't grease up the cards", offset: 3, priority: "high" }, { title: "Drinks within arm's reach of the table", offset: 2 }]),
      logistics([{ title: "Table big enough, chairs for everyone, good light", offset: 2, priority: "high" }]),
      budget(),
    ],
  },
  {
    key: "holiday-dinner",
    label: "Holiday Dinner",
    emoji: "🎄",
    blurb: "The traditional one — big table, old recipes, full house.",
    category: "Seasonal",
    defaultGuests: 14,
    sections: [
      invites([{ title: "Confirm who is traveling and who is staying over", offset: 30, priority: "high" }]),
      food([
        { title: "Order the turkey, ham, or centerpiece roast", offset: 21, priority: "high" },
        { title: "Assign side dishes to family members", offset: 14 },
        { title: "Pull the family recipes out", offset: 21 },
        { title: "Oven schedule — you only have so many racks", offset: 3, priority: "high" },
        { title: "Leftover containers for everyone to take home", offset: 3 },
      ]),
      sec("Traditions", "🕯️", [
        { title: "The thing you always do (and who leads it)", offset: 14 },
        { title: "Holiday playlist or the movie that goes on after", offset: 7 },
        { title: "Gift exchange or secret santa rules", offset: 21 },
        { title: "Set a place for whoever can't be there", offset: 3 },
        { title: "Kids' table and something to keep them busy", offset: 7 },
      ]),
      decor([{ title: "Seasonal decor and the good tablecloth", offset: 10 }]),
      gifts([{ title: "Host gifts and stocking fillers", offset: 14 }]),
      logistics([{ title: "Sleeping arrangements for anyone staying over", offset: 10 }, { title: "Extra chairs and a table extension", offset: 7 }]),
      memories([{ title: "The annual group photo", offset: 1 }]),
      budget(),
      timeline(),
    ],
  },
  {
    key: "diwali",
    label: "Diwali Celebration",
    emoji: "🪔",
    blurb: "Lights, sweets, puja, and the whole family in one house.",
    category: "Seasonal",
    defaultGuests: 30,
    sections: [
      sec("Rituals & Puja", "🪔", [
        { title: "Confirm the puja muhurat timing", offset: 14, priority: "high" },
        { title: "Puja thali: diya, roli, rice, flowers, incense", offset: 7, priority: "high" },
        { title: "Lakshmi-Ganesh idols or photos", offset: 14 },
        { title: "Clean the house top to bottom before the day", offset: 10, priority: "high" },
        { title: "Rangoli design and colors", offset: 5 },
        { title: "Diyas, wicks, oil, and tea lights", offset: 7, priority: "high" },
        { title: "New clothes for the family", offset: 21 },
      ]),
      sec("Sweets & Gifting", "🍬", [
        { title: "Order or make mithai", offset: 14, priority: "high" },
        { title: "Dry fruit and sweet boxes for gifting", offset: 12, priority: "high" },
        { title: "List of homes to deliver boxes to", offset: 10 },
        { title: "Gifts for household help and neighbors", offset: 10 },
        { title: "Shagun envelopes and cash for the kids", offset: 5 },
      ]),
      invites([{ title: "Coordinate with family so visits don't collide", offset: 14 }]),
      food([
        { title: "Festive menu: snacks, mains, and sweets", offset: 12, priority: "high" },
        { title: "Vegetarian and Jain options", offset: 10 },
        { title: "Chai and coffee service running all evening", offset: 3 },
      ]),
      decor([
        { title: "String lights inside and along the entrance", offset: 7, priority: "high" },
        { title: "Torans and marigold garlands for the doors", offset: 5 },
        { title: "Floating candles and flower bowls", offset: 3 },
      ]),
      sec("Fireworks & Safety", "✨", [
        { title: "Buy fireworks or sparklers", offset: 7 },
        { title: "Bucket of water, sand, and a first-aid kit", offset: 2, priority: "high" },
        { title: "Check local rules and quiet hours", offset: 7 },
        { title: "Plan for pets and elders sensitive to noise", offset: 3 },
      ]),
      memories(),
      budget(),
      timeline(),
    ],
  },
  {
    key: "new-year",
    label: "New Year's Eve",
    emoji: "🎆",
    blurb: "Everything builds to one minute at midnight.",
    category: "Seasonal",
    defaultGuests: 25,
    sections: [
      sec("The Countdown", "🎆", [
        { title: "Champagne poured and handed out by 11:50", offset: 0, priority: "high" },
        { title: "Enough glasses for a toast", offset: 5 },
        { title: "Stream or TV for the ball drop, sound tested", offset: 1, priority: "high" },
        { title: "Party poppers, confetti, hats, sparklers", offset: 7 },
        { title: "Resolution cards or a wish jar", offset: 5 },
        { title: "Playlist that peaks at midnight", offset: 3 },
      ]),
      invites([{ title: "Set the dress code", offset: 21 }]),
      food([{ title: "Food that holds for hours, not a sit-down meal", offset: 10 }, { title: "Late-night snack after midnight", offset: 5 }, { title: "Coffee and water station", offset: 3 }]),
      decor([{ title: "Metallics, balloon drop, and good lighting", offset: 10 }]),
      logistics([{ title: "Rides home, crash space, and cab money", offset: 3, priority: "high" }]),
      entertainment(),
      memories([{ title: "Photo booth with a year prop", offset: 7 }]),
      budget(),
      timeline(),
    ],
  },
  {
    key: "graduation",
    label: "Graduation Party",
    emoji: "🎓",
    blurb: "Years of work, one afternoon of being fussed over.",
    category: "Milestones",
    defaultGuests: 40,
    sections: [
      invites([{ title: "Work around the ceremony schedule", offset: 40, priority: "high" }]),
      sec("Celebrating the Grad", "🎓", [
        { title: "Photo timeline: kindergarten to now", offset: 14 },
        { title: "Display the diploma, cap, and gown", offset: 3 },
        { title: "Card and money box", offset: 7 },
        { title: "Advice cards for the next chapter", offset: 10 },
        { title: "Toast from a parent or mentor", offset: 5 },
        { title: "School colors in the decor", offset: 14 },
      ]),
      food([{ title: "Open-house style food that runs for hours", offset: 12 }, { title: "Cake with the school colors", offset: 14 }]),
      decor(),
      gifts([{ title: "Gift ideas for the next chapter", offset: 14 }]),
      memories(),
      logistics([{ title: "Plan for guests dropping in across the whole day", offset: 7 }]),
      budget(),
      timeline(),
    ],
  },
  {
    key: "farewell",
    label: "Farewell / Send-off",
    emoji: "✈️",
    blurb: "One last good night before they go.",
    category: "Gatherings",
    defaultGuests: 25,
    sections: [
      invites([{ title: "Reach everyone who'd regret missing it", offset: 21, priority: "high" }]),
      sec("The Send-off", "💌", [
        { title: "Group card or memory book everyone signs", offset: 14, priority: "high" },
        { title: "Collect photos and messages for a montage", offset: 14 },
        { title: "Toast and speech order", offset: 5 },
        { title: "Group gift: collect contributions", offset: 21 },
        { title: "Something small and portable — they're packing", offset: 10 },
        { title: "Swap contact info and set the next call", offset: 0 },
      ]),
      food([{ title: "Their favorite meal or restaurant", offset: 14 }]),
      decor([{ title: "Photos from the years together", offset: 7 }]),
      memories([{ title: "Group photo before anyone leaves", offset: 0, priority: "high" }]),
      entertainment(),
      budget(),
      timeline(),
    ],
  },
  {
    key: "puja",
    label: "Puja / House Blessing",
    emoji: "🙏",
    blurb: "Ritual first, feast after.",
    category: "Seasonal",
    defaultGuests: 20,
    sections: [
      sec("Rituals", "🙏", [
        { title: "Book the pandit and confirm the muhurat", offset: 21, priority: "high" },
        { title: "Get the samagri list from the pandit", offset: 14, priority: "high" },
        { title: "Puja items: diya, incense, kalash, coconut, flowers", offset: 7 },
        { title: "Prasad and bhog preparation", offset: 2, priority: "high" },
        { title: "Clean and prepare the puja space", offset: 2 },
        { title: "Seating on the floor: mats, cushions, chairs for elders", offset: 3 },
        { title: "Havan setup and ventilation", offset: 3 },
        { title: "Dakshina envelopes", offset: 2 },
      ]),
      invites([{ title: "Tell guests the start time is the actual start time", offset: 10 }]),
      food([{ title: "Sattvic meal after the puja", offset: 7, priority: "high" }, { title: "Serve prasad to everyone before they leave", offset: 0 }]),
      decor([{ title: "Rangoli, torans, and fresh flowers", offset: 3 }]),
      logistics([{ title: "Shoe area at the entrance", offset: 1 }]),
      memories(),
      budget(),
      timeline(),
    ],
  },
  {
    key: "reunion",
    label: "Family Reunion",
    emoji: "👨‍👩‍👧",
    blurb: "Many households, many ages, one weekend.",
    category: "Gatherings",
    defaultGuests: 40,
    sections: [
      sec("Coordination", "📇", [
        { title: "Build a contact list for every household", offset: 120, priority: "high" },
        { title: "Poll for a date that works", offset: 110, priority: "high" },
        { title: "Pick a location central to most people", offset: 100 },
        { title: "Set up a shared group chat or page", offset: 90 },
        { title: "Decide the cost split", offset: 80, priority: "high" },
        { title: "Lodging list: hotels and who hosts whom", offset: 60 },
      ]),
      food([{ title: "Potluck assignments by household", offset: 30 }, { title: "Plan for every meal across the weekend", offset: 45, priority: "high" }]),
      entertainment([
        { title: "Activities for kids, adults, and elders", offset: 30, priority: "high" },
        { title: "Family trivia or a story-sharing hour", offset: 21 },
        { title: "Sports, cards, or a group outing", offset: 30 },
      ]),
      memories([
        { title: "Big group photo — book a photographer or set a tripod", offset: 21, priority: "high" },
        { title: "Family tree display", offset: 30 },
        { title: "Ask elders to share stories, and record them", offset: 14 },
        { title: "Shared album everyone can upload to", offset: 7 },
      ]),
      gifts([{ title: "Matching shirts or keepsakes", offset: 30 }]),
      logistics([{ title: "Accessibility: seating, shade, restrooms", offset: 21, priority: "high" }]),
      budget(),
      timeline(),
    ],
  },
  {
    key: "picnic",
    label: "Picnic / Park Day",
    emoji: "🧺",
    blurb: "Everything has to fit in a basket and survive the drive.",
    category: "Gatherings",
    defaultGuests: 10,
    sections: [
      sec("Pack List", "🧺", [
        { title: "Blankets and folding chairs", offset: 3 },
        { title: "Cooler with ice packs", offset: 1, priority: "high" },
        { title: "Reusable plates, cups, and cutlery", offset: 2 },
        { title: "Trash bags — pack it all out", offset: 1, priority: "high" },
        { title: "Sunscreen, bug spray, wet wipes", offset: 2 },
        { title: "Bottle opener, knife, cutting board", offset: 1 },
        { title: "Speaker, book, and a frisbee", offset: 2 },
      ]),
      sec("Location", "📍", [
        { title: "Scout the spot and check if it needs a permit", offset: 10, priority: "high" },
        { title: "Confirm parking and how far the walk is", offset: 7 },
        { title: "Check shade and restrooms", offset: 7 },
        { title: "Share a pin with everyone", offset: 2, priority: "high" },
        { title: "Check the forecast and set a rain call time", offset: 2, priority: "high" },
      ]),
      food([{ title: "Food that travels: no mayo, nothing that wilts", offset: 5, priority: "high" }, { title: "Pre-cut and pre-portion everything at home", offset: 1 }]),
      invites(),
      memories(),
      budget(),
    ],
  },
  {
    key: "movie-night",
    label: "Movie Night",
    emoji: "🍿",
    blurb: "Low effort, high comfort.",
    category: "Gatherings",
    defaultGuests: 6,
    sections: [
      sec("The Screening", "🍿", [
        { title: "Pick the film (or a shortlist to vote on)", offset: 5, priority: "high" },
        { title: "Check you can actually stream or rent it", offset: 2, priority: "high" },
        { title: "Test the projector or TV and the sound", offset: 1 },
        { title: "Subtitles on, notifications off", offset: 0 },
        { title: "Blankets, pillows, and enough seats facing the screen", offset: 1 },
        { title: "Set a start time and actually start then", offset: 0 },
      ]),
      food([{ title: "Popcorn and a topping bar", offset: 2 }, { title: "Candy and snacks that aren't loud", offset: 2 }, { title: "Order dinner or make it a themed meal", offset: 1 }]),
      invites(),
      budget(),
    ],
  },
  {
    key: "trip",
    label: "Trip / Getaway",
    emoji: "🗺️",
    blurb: "Flights, a house, and an itinerary with room to breathe.",
    category: "Travel",
    defaultGuests: 4,
    sections: [
      sec("Booking", "✈️", [
        { title: "Lock the dates with everyone", offset: 90, priority: "high" },
        { title: "Set the budget per person", offset: 88, priority: "high" },
        { title: "Book flights or plan the drive", offset: 75, priority: "high" },
        { title: "Book the stay", offset: 70, priority: "high" },
        { title: "Rental car or local transport", offset: 45 },
        { title: "Travel insurance", offset: 45 },
        { title: "Check passports, visas, and vaccinations", offset: 60, priority: "high" },
      ]),
      sec("Itinerary", "📅", [
        { title: "One anchor plan per day, no more", offset: 30, priority: "high" },
        { title: "Book the things that sell out", offset: 40, priority: "high" },
        { title: "Restaurant reservations", offset: 21 },
        { title: "Map out travel time between stops", offset: 14 },
        { title: "Leave one day completely open", offset: 30 },
        { title: "Arrival day plan for when you're tired", offset: 14 },
      ]),
      sec("Packing & Prep", "🎒", [
        { title: "Weather check and pack accordingly", offset: 3, priority: "high" },
        { title: "Chargers, adapters, and a battery pack", offset: 2 },
        { title: "Medications and a small first-aid kit", offset: 3 },
        { title: "Download maps, tickets, and boarding passes offline", offset: 1, priority: "high" },
        { title: "Tell the bank you're traveling; get local cash", offset: 5 },
        { title: "House sitting: plants, pets, mail", offset: 7, priority: "high" },
        { title: "Share the itinerary with someone at home", offset: 2 },
      ]),
      budget(),
      memories(),
    ],
  },
  {
    key: "first-birthday",
    label: "Baby's First Birthday",
    emoji: "🎈",
    blurb: "Short, sweet, and scheduled around the nap.",
    category: "Celebrations",
    defaultGuests: 20,
    sections: [
      sec("Baby's Day", "🍰", [
        { title: "Schedule the whole thing around the nap", offset: 21, priority: "high" },
        { title: "Keep it to 2 hours", offset: 21 },
        { title: "Smash cake plus a real cake for guests", offset: 14, priority: "high" },
        { title: "Drop cloth or splash mat under the high chair", offset: 5 },
        { title: "Change of clothes for baby (and for you)", offset: 2 },
        { title: "Monthly photo banner: 1 to 12 months", offset: 10 },
        { title: "Quiet room for naps and feeding", offset: 3 },
      ]),
      invites([{ title: "Ask which kids are coming and how old", offset: 21 }]),
      food([{ title: "Adult food, kid food, and baby-safe bites", offset: 10 }]),
      decor([{ title: "Theme decor and a highchair banner", offset: 12 }]),
      gifts([{ title: "Suggest gifts they'll grow into", offset: 14 }]),
      memories([{ title: "Photographer or a designated photo person for the smash", offset: 10, priority: "high" }]),
      logistics([{ title: "Baby-proof anything within reach", offset: 2, priority: "high" }]),
      budget(),
      timeline(),
    ],
  },
  {
    key: "retirement",
    label: "Retirement Party",
    emoji: "🏖️",
    blurb: "Decades of work, one very good afternoon.",
    category: "Milestones",
    defaultGuests: 40,
    sections: [
      invites([{ title: "Invite colleagues past and present", offset: 35, priority: "high" }]),
      sec("The Tribute", "🏆", [
        { title: "Career timeline display", offset: 21 },
        { title: "Collect stories and photos from colleagues", offset: 30, priority: "high" },
        { title: "Speech order: boss, peer, family", offset: 10 },
        { title: "Group gift and card", offset: 21 },
        { title: "Plaque or keepsake", offset: 21 },
        { title: "Video messages from those who can't attend", offset: 21 },
      ]),
      food([{ title: "Their favorite food and drink", offset: 14 }, { title: "Cake with a retirement theme", offset: 14 }]),
      decor(),
      gifts([{ title: "Gift for the next chapter: travel, hobby, rest", offset: 21 }]),
      memories(),
      logistics(),
      budget(),
      timeline(),
    ],
  },
  {
    key: "potluck",
    label: "Potluck",
    emoji: "🥘",
    blurb: "Everyone brings one thing and nobody brings seven salads.",
    category: "Gatherings",
    defaultGuests: 15,
    sections: [
      sec("Dish Assignments", "🥘", [
        { title: "Split the list: mains, sides, salads, desserts, drinks", offset: 14, priority: "high" },
        { title: "Assign a category to each guest", offset: 12, priority: "high" },
        { title: "Shared list so people see what's taken", offset: 12 },
        { title: "Ask everyone to label allergens", offset: 7, priority: "high" },
        { title: "Ask people to bring their own serving spoon", offset: 5 },
        { title: "Cover the gaps yourself", offset: 3 },
      ]),
      invites(),
      food([{ title: "Provide the base: rice, bread, drinks, ice", offset: 3 }, { title: "Oven and counter space plan for reheating", offset: 2, priority: "high" }]),
      logistics([{ title: "Takeaway containers so leftovers go home", offset: 2 }, { title: "Label cards and a pen at the buffet", offset: 1 }]),
      decor(),
      budget(),
      timeline(),
    ],
  },
  {
    key: "custom",
    label: "Something Else",
    emoji: "✨",
    blurb: "Start from a clean, general-purpose plan and shape it yourself.",
    category: "Other",
    defaultGuests: 15,
    sections: [invites(), food(), decor(), gifts(), logistics(), entertainment(), memories(), budget(), timeline()],
  },
];

export const TEMPLATE_BY_KEY: Record<string, EventTemplate> = Object.fromEntries(
  EVENT_TEMPLATES.map((t) => [t.key, t]),
);

export const CATEGORIES = Array.from(new Set(EVENT_TEMPLATES.map((t) => t.category)));

export function templateFor(key: string): EventTemplate {
  return TEMPLATE_BY_KEY[key] ?? TEMPLATE_BY_KEY.custom;
}

/** Titles produced by the shared packs above — anything else is bespoke to one event type. */
const PACK_TITLES = new Set([
  "Guests & Invites",
  "Food & Drink",
  "Decor & Ambience",
  "Gifts & Favors",
  "Logistics & Setup",
  "Day-Of Timeline",
  "Photos & Memories",
  "Budget & Shopping",
  "Entertainment",
]);

/** Always-on essentials. Everything else starts off, so a new plan is small. */
const ESSENTIAL_TITLES = new Set(["Guests & Invites", "Food & Drink"]);

/**
 * A section is suggested by default if it's specific to this kind of event
 * (a kids' party needs its Kids' Zone) or it's one of the two essentials.
 * The rest are offered but unchecked, so nobody starts with 53 tasks.
 */
export function isSuggestedSection(title: string): boolean {
  return !PACK_TITLES.has(title) || ESSENTIAL_TITLES.has(title);
}

export function suggestedSections(tpl: EventTemplate): string[] {
  return tpl.sections.filter((s) => isSuggestedSection(s.title)).map((s) => s.title);
}

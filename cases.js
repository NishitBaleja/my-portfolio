/* =========================================================
   CASE STUDIES — the content behind the work cards.
   Every case here is a self-initiated CONCEPT (spec work), and each page says so.
   We add them one at a time: to add a case, copy the object below, change the text and images,
   and give its card in index.html href="#work/<slug>" and data-case="<slug>" (see the Air India card).
   For real client work, set kind to "Client work".
   Images live in assets/work/ (card 4:5, hero 16:9, detail 16:10), rendered in Blender.
   A "plane3d" module is the live 3D key visual (plane3d.js, assets in assets/work/plane/); its poster is the still fallback.
   ========================================================= */
(() => {
  window.CASES = [
    /* ---------------------------------------------------------------- AIR INDIA */
    {
      slug: "air-india",
      client: "Air India",
      title: ["Air", "India"],
      tag: "Brand Platform",
      kind: "Concept",
      discipline: "Brand platform",
      year: "2026",
      type: "Self-initiated concept",
      role: "Creative strategy & concept",
      scope: "Brand platform · Campaign · Onboard rituals · Social",
      color: { a: "#ff3b1f", onA: "#0e0d0c", panel: "#ff3b1f", onPanel: "#0e0d0c" },
      images: { card: "assets/work/air-india-card.webp", hero: "assets/work/air-india-hero.webp", detail: "assets/work/air-india-plane.webp" },
      alt: { hero: "3D render: a row of aircraft windows in a coral-red cabin wall, morning light outside", detail: "3D render: a twin-engine airliner in a concept Air India livery climbing through a golden-hour sky, with a gold window mark on its red tail" },
      line: "India begins at the door.",
      intro: "Air India has a new owner, a new look and hundreds of new aircraft on order. Seats, screens and menus will keep getting better, but any airline can buy those. This concept looks for the one thing rivals can’t copy: the feeling of coming home.",
      challenge: "On long-haul routes, people choose on price, timing and product, and on product the big Gulf and Southeast Asian airlines set the standard. Matching them seat for seat is necessary, but it won’t make anyone love Air India. The real job: give the world’s largest diaspora a reason to choose India’s flag carrier that has nothing to do with legroom.",
      insight: "For an Indian living abroad, home doesn’t begin at arrivals. It begins at the aircraft door, with the first “Namaste”.",
      strategy: [
        ["Audience", "The global Indian family: students in Toronto, nurses in London, engineers in California, and the parents who fly out to see them. Over 30 million people for whom a flight to India is never just a trip."],
        ["Positioning", "Other airlines fly you to India. Air India is where India starts.", true],
        ["Role of the brand", "Make the cabin India’s front door, with the language, food, music and warmth that say you’re home hours before you land."],
      ],
      pillars: [
        ["The First Namaste", "Crew greet every passenger at the door in the language of where the flight is going: Kem cho, Vanakkam, Sat Sri Akal, Namaskara."],
        ["The Taste of Arrival", "The last meal before landing comes from the city you’re flying into: vada pav into Mumbai, appam and stew into Kochi, chole kulche into Delhi. Always with chai."],
        ["The Window Seat", "On the way down, the captain names what’s below: the Western Ghats, the Yamuna, the lights of Marine Drive. The first view of home becomes part of the flight."],
      ],
      idea: "One line that turns every touchpoint into proof. If India begins at the door, the departure gate becomes a border, the boarding pass becomes a ticket home, and the crew are the first family you meet.",
      work: [
        { type: "plane3d", poster: "assets/work/air-india-plane.webp", label: "Key visual · Concept livery", note: "Real-time 3D", stillNote: "3D render · Made in Blender",
          aria: "A real-time 3D airliner in a concept Air India livery. Scroll to watch it take off from runway 23 and climb into a golden-hour sky. Drag, or use the left and right arrow keys, to look around.",
          phases: [["On the runway", "Lined up on runway 23. Cleared for take-off."], ["Wheels up", "Rotate. Positive climb. Gear up."], ["Into the golden hour", "Next stop: home."]],
          caption: "A gold window on the tail. Every window seat, a first view of home." },
        { type: "billboard", label: "Out of home · departure gates", note: "London Heathrow · one of six gate takeovers",
          kicker: "Gate 23", headline: "Mumbai is 9 hours away. India is at Gate 23.", foot: "Air India · India begins at the door.", bg: "#ff3b1f", fg: "#0e0d0c" },
        { type: "ticket", label: "Boarding pass", note: "Printed + mobile wallet",
          brand: "Air India", from: "Anywhere", to: "Home",
          fields: [["Passenger", "Every Indian, everywhere"], ["Gate", "23"], ["Seat", "Window"], ["Boarding", "At the door"]], stub: ["Class", "Family"] },
        { type: "tiles", label: "Social · The First Namaste", note: "Instagram carousel", cols: 3, tiles: [
          { bg: "#ff3b1f", fg: "#0e0d0c", big: "Kem cho.", small: "Gujarati" },
          { bg: "#0e0d0c", fg: "#f3eee6", big: "Vanakkam.", small: "Tamil" },
          { bg: "#ffd2c4", fg: "#0e0d0c", big: "Sat Sri Akal.", small: "Punjabi" },
        ], caption: "The first word you hear at the door, in your language." },
        { type: "menu", label: "Onboard · The Taste of Arrival", note: "Menu cards · last service before landing", when: "90 min before landing", cards: [
          { city: "Mumbai", route: "London → Mumbai", dish: "Vada pav", desc: "Spiced potato fritter in a soft pav, dry garlic chutney, one fried green chilli.", chai: "Cutting chai", chaiDesc: "Half a glass, strong, with ginger." },
          { city: "Kochi", route: "Dubai → Kochi", dish: "Appam & stew", desc: "Lace-edged rice appam with a mild vegetable stew in coconut milk.", chai: "Chaya", chaiDesc: "Kerala tea, pulled high until it froths." },
          { city: "Delhi", route: "Toronto → Delhi", dish: "Chole kulche", desc: "Spiced white chickpeas, butter-brushed kulcha, onion and lemon.", chai: "Masala chai", chaiDesc: "Ginger, cardamom and clove." },
        ], caption: "The last meal before landing comes from the city you’re flying into." },
        { type: "announce", label: "Onboard · The Window Seat", note: "Captain’s script", who: "From the flight deck", when: "20 min to Mumbai", lines: [
          "Good morning, this is your captain.",
          "If you’re sitting on the left, look out now. That ridge below us is the Western Ghats.",
          "In a few minutes you’ll see the curve of Marine Drive.",
          "Welcome home.",
        ], caption: "The captain names what’s below, so the first view of home becomes part of the flight." },
        { type: "storyboard", label: "Film · “The Door” · 60 seconds", note: "Storyboard", frames: [
          ["Toronto, 6:00 a.m.", "A nurse walks home after a night shift. Snow, silence, and a voice note from Ma she hasn’t had time to play.", "00:00", "Sound: boots on snow. A phone buzzes, unanswered."],
          ["London, 11:30 p.m.", "A student eats instant noodles at his desk. On the laptop, a Diwali video call keeps freezing.", "00:14", "Sound: Diwali fireworks through a laptop speaker, then silence."],
          ["New York, 7:15 a.m.", "A father knots his tie in a hotel mirror and practises a promise: “This year, for sure.”", "00:29", "Sound: a hotel alarm, the city waking up."],
          ["The aircraft door", "A crew member smiles: “Namaste. Welcome home.” Super: India begins at the door.", "00:45", "Music lifts. End card: the gold window mark."],
        ] },
      ],
      rollout: [
        ["Tease", "6 weeks before Diwali", "Gate takeovers in London, Toronto, New York and Dubai. A social countdown: days until home."],
        ["Launch", "Diwali travel season", "The film, The First Namaste and The Taste of Arrival go live on international routes at the peak of the homecoming season."],
        ["Sustain", "All year", "#MyFirstNamaste invites passengers to share the moment they felt home. New rituals for Holi, Eid, Onam, Pongal and Christmas."],
      ],
      measures: [
        ["+10 pts", "Preference for Air India among overseas Indians on key routes"],
        ["+15%", "Share of search against rival airlines in diaspora markets"],
        ["Top 3", "“Felt welcome” score in post-flight surveys, against rival airlines"],
        ["50K", "#MyFirstNamaste stories shared in year one"],
      ],
      disclaimer: "A self-initiated concept, made to show how I approach a brief. It was not commissioned by, and is not affiliated with, Air India. All names and marks belong to their owners. Every number on this page is a target, not a result.",
    },
  ];
})();

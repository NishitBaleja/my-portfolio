/* =========================================================
   CASE STUDIES — the content behind each work card.
   Every case here is a self-initiated CONCEPT (spec work), and each page says so.
   To add a real project: copy one object, change the text and images, and set kind to "Client work".
   Images live in assets/work/ (card 4:5, hero 16:9, detail 16:10), rendered in Blender.
   ========================================================= */
(() => {
  // a tiny live "territory map" for the Run The City app screen
  function runMap() {
    const fills = ["#ff3b1f", "#ff3b1f", "#f3eee6", "#6e6862", "#2a2624", "#2a2624", "#ff3b1f", "#2a2624"];
    let seed = 9;
    const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    let rects = "";
    for (let y = 0; y < 10; y++) {
      for (let x = 0; x < 9; x++) {
        const f = fills[Math.floor(rnd() * fills.length)];
        rects += `<rect x="${6 + x * 21}" y="${6 + y * 21}" width="17" height="17" rx="2" fill="${f}"/>`;
      }
    }
    return `<svg class="ph-map__svg" viewBox="0 0 200 218" aria-hidden="true">${rects}
      <path d="M25 214V130H109V46H172" fill="none" stroke="#ff3b1f" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="172" cy="46" r="6" fill="#ff3b1f" stroke="#0e0d0c" stroke-width="2"/></svg>`;
  }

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
      images: { card: "assets/work/air-india-card.webp", hero: "assets/work/air-india-hero.webp", detail: "assets/work/air-india-detail.webp" },
      alt: { hero: "3D render: a row of aircraft windows in a coral-red cabin wall, morning light outside", detail: "3D render: an aircraft window with a gold rim, the sun rising over hills outside" },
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
        { type: "storyboard", label: "Film · “The Door” · 60 seconds", note: "Storyboard", frames: [
          ["Toronto, 6:00 a.m.", "A nurse walks home after a night shift. Snow, silence, and a voice note from Ma she hasn’t had time to play."],
          ["London, 11:30 p.m.", "A student eats instant noodles at his desk. On the laptop, a Diwali video call keeps freezing."],
          ["New York, 7:15 a.m.", "A father knots his tie in a hotel mirror and practises a promise: “This year, for sure.”"],
          ["The aircraft door", "A crew member smiles: “Namaste. Welcome home.” Super: India begins at the door."],
        ] },
        { type: "image", src: "assets/work/air-india-detail.webp", label: "Key visual", note: "Made in Blender", caption: "Every window seat, a first view of home." },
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

    /* ---------------------------------------------------------------- RUN THE CITY */
    {
      slug: "run-the-city",
      client: "Sportswear brand (fictional)",
      title: ["Run", "The City"],
      tag: "Campaign",
      kind: "Concept",
      discipline: "Integrated campaign",
      year: "2026",
      type: "Self-initiated concept",
      role: "Creative strategy & campaign idea",
      scope: "Campaign · App feature · Live billboards · Community",
      color: { a: "#ff3b1f", onA: "#0e0d0c", panel: "#161413", onPanel: "#ff3b1f" },
      images: { card: "assets/work/run-the-city-card.webp", hero: "assets/work/run-the-city-hero.webp", detail: "assets/work/run-the-city-detail.webp" },
      alt: { hero: "3D render: a dark city grid at dawn, crossed by a glowing red running route", detail: "3D render: street-level view of a glowing red running lane between dark towers" },
      line: "The city is the track.",
      intro: "Running is booming in Indian cities, but most young people still see it as a treadmill chore or a marathon they’ll never be ready for. This concept turns the city itself into the reason to run.",
      challenge: "Sportswear brands talk to people who already run, with medals, personal bests and pros. Millions of 18–30-year-olds who’d like to be fitter never start, because running feels lonely, boring or made for someone else. The job: get them out of the door, and make the brand part of why.",
      insight: "In a city of twenty million people, the streets are only empty at 5 a.m. And they belong to whoever shows up.",
      strategy: [
        ["Audience", "Young city people who want to move but hate the treadmill: groups of friends, office teams, college clubs."],
        ["Positioning", "Not a race. A takeover. Every run claims a piece of your city.", true],
        ["Role of the brand", "Give people a game, a crew and a map, so running feels like owning the city instead of suffering through it."],
      ],
      pillars: [
        ["Claim the streets", "Every run paints its route on a live city map. Run a street more than anyone else and it’s yours, until someone takes it back."],
        ["Run in crews", "Neighbourhoods, offices and colleges form crews and fight for territory. Friends keep you going; rivals keep it fun."],
        ["Own the dawn", "Sunday takeovers at 5 a.m. on the city’s most famous roads, with music, chai and a finish line that moves every week."],
      ],
      idea: "A city-wide game of territory, played on foot. The map is the media: the more people run, the more the campaign builds itself.",
      work: [
        { type: "posters", label: "Posters · neighbourhood series", note: "Mumbai, season 1", posters: [
          { bg: "#ff3b1f", fg: "#0e0d0c", big: "Bandra is ours.", small: "— Pali Hill Crew. Come take it." },
          { bg: "#0e0d0c", fg: "#f3eee6", big: "Worli sleeps. We don’t.", small: "Sunday takeover · 5:00 a.m." },
          { bg: "#f3eee6", fg: "#0e0d0c", big: "Andheri East: unclaimed.", small: "Be the first crew on the map." },
        ] },
        { type: "phone", label: "App · the live map", note: "Territory feature", screen: "map", html: `
          <div class="ph-app ph-dark">
            <div class="ph-top mono"><span>Run The City</span><span>Season 1</span></div>
            <p class="ph-title">Bandra West</p>
            ${runMap()}
            <ol class="ph-board">
              <li><i style="background:#ff3b1f"></i>Pali Hill Crew<b>41</b></li>
              <li><i style="background:#f3eee6"></i>BKC Breakfast Club<b>33</b></li>
              <li><i style="background:#6e6862"></i>Juhu Joggers<b>27</b></li>
            </ol>
          </div>`,
          sideTitle: "The live map", sideText: "Every run paints the city. Crews watch their territory grow, lose streets overnight and plan the Sunday comeback." },
        { type: "billboard", label: "Live digital billboard", note: "Linking Road, Bandra · updated every hour",
          kicker: "Live", headline: "This street belongs to the Pali Hill Crew. For now.", foot: "Run The City · Season 1", bg: "#0e0d0c", fg: "#f3eee6", accent: "#ff3b1f" },
        { type: "image", src: "assets/work/run-the-city-detail.webp", label: "Key visual", note: "Made in Blender", caption: "Dawn on an empty avenue: the only race track a city really needs." },
      ],
      rollout: [
        ["Seed", "4 weeks before launch", "Recruit 50 founding crews through running clubs, colleges and offices. They claim the first streets before anyone else can."],
        ["Launch", "Season 1 · 10 weeks", "Live billboards show who owns each neighbourhood. Sunday dawn takeovers on Marine Drive, Bandstand and Carter Road."],
        ["Scale", "Seasons 2 and 3", "Season finals, crew kits for the winners, and new cities: Bengaluru, Delhi and Pune."],
      ],
      measures: [
        ["100K", "People who run their first 5K in season one"],
        ["1,000", "Active crews on the map"],
        ["2.5", "Runs per week for each active runner"],
        ["+12 pts", "Brand consideration among 18–30-year-olds who don’t run yet"],
      ],
      disclaimer: "A self-initiated concept for a fictional brand, made to show how I approach a brief. Every number on this page is a target, not a result.",
    },

    /* ---------------------------------------------------------------- CHAI & CO. */
    {
      slug: "chai-and-co",
      client: "Chai & Co. (fictional brand)",
      title: ["Chai", "& Co."],
      tag: "Content System",
      kind: "Concept",
      discipline: "Social-first content",
      year: "2026",
      type: "Self-initiated concept",
      role: "Content strategy & system design",
      scope: "Content system · Social formats · Tone of voice",
      color: { a: "#e6b980", onA: "#1f1208", panel: "#c47a3a", onPanel: "#1f1208" },
      images: { card: "assets/work/chai-card.webp", hero: "assets/work/chai-hero.webp", detail: "assets/work/chai-detail.webp" },
      alt: { hero: "3D render: three terracotta kulhads with cardamom pods and cinnamon sticks in warm light", detail: "3D render: looking into a kulhad of milky chai" },
      line: "Make time for chai.",
      intro: "Chai & Co. makes great chai blends, but on social it looked like every other D2C brand: product shots, offers, repeat. This concept builds a content system around what chai has always really been about: a pause.",
      challenge: "The brand was posting more and being remembered less. Every post was made from scratch by whoever had time, with no idea holding it together. The job: one idea that can power a year of content and still feel fresh in month twelve.",
      insight: "Nobody needs chai. What they need is the five minutes that come with it.",
      strategy: [
        ["Audience", "Young professionals living on back-to-back calls, who grew up on home-made chai and now drink it from a desk mug."],
        ["Positioning", "Chai & Co. doesn’t sell tea. It sells the break.", true],
        ["Role of the brand", "Show up at the moment people need a pause, every day, and make those five minutes better."],
      ],
      pillars: [
        ["The 4 p.m. Break", "A post every day at 4 p.m.: a 30-second reset, a joke, a story, a reason to stand up and put the kettle on."],
        ["Chai Across India", "A series on how India drinks chai: Irani chai in Hyderabad, noon chai in Kashmir, cutting chai at a Mumbai tapri, sulaimani in Kozhikode."],
        ["Who’s on Break", "Short interviews with people in India’s busiest jobs, filmed during their chai break: nurses, drivers, chefs, coders."],
      ],
      idea: "A content system, not a campaign: three pillars, fixed formats and one daily slot, so a small team can post every day without starting from zero.",
      work: [
        { type: "tiles", label: "Instagram grid", note: "First three weeks", cols: 3, tiles: [
          { bg: "#c47a3a", fg: "#1f1208", big: "4:00 PM", small: "Every day" },
          { img: "assets/work/chai-detail.webp", pos: "50% 45%" },
          { bg: "#f3eee6", fg: "#1f1208", big: "Put the kettle on.", small: "The 4 p.m. Break" },
          { bg: "#3b2210", fg: "#e6b980", big: "Noon chai", small: "Kashmir · Chai Across India" },
          { bg: "#e6b980", fg: "#1f1208", big: "Cutting chai: half a cup, double the gossip.", small: "Mumbai" },
          { bg: "#1f1208", fg: "#f3eee6", big: "Who’s on break?", small: "Ep. 04 · Night-shift nurse" },
          { img: "assets/work/chai-card.webp", pos: "50% 35%" },
          { bg: "#f3eee6", fg: "#c47a3a", big: "Ma’s chai > your chai.", small: "Poll · 4 p.m." },
          { bg: "#c47a3a", fg: "#f3eee6", big: "Irani chai", small: "Hyderabad · Chai Across India" },
        ] },
        { type: "table", label: "The system", note: "Pillars, formats, rhythm",
          head: ["Pillar", "Format", "When", "What it’s for"],
          rows: [
            ["The 4 p.m. Break", "15-second reel + story poll", "Every day, 4 p.m.", "Habit and saves"],
            ["Chai Across India", "Carousel + 3-minute mini-doc", "Every Sunday", "Shares and new followers"],
            ["Who’s on Break", "Interview reel", "Twice a month", "Watch time and warmth"],
          ] },
        { type: "phone", label: "The 4 p.m. nudge", note: "Push notification", screen: "lock", html: `
          <div class="ph-app ph-lock">
            <p class="ph-lock__time">16:00</p>
            <p class="ph-lock__date mono">Thursday</p>
            <div class="ph-notif"><div class="ph-notif__head"><b>Chai &amp; Co.</b><span class="mono">now</span></div>
              <p>It’s 4 o’clock. Stand up, stretch, put the kettle on.</p></div>
          </div>`,
          sideTitle: "One nudge a day", sideText: "The same time every day, with a different reason to stop. Small enough to keep up, regular enough to become a habit." },
        { type: "image", src: "assets/work/chai-detail.webp", label: "Key visual", note: "Made in Blender", caption: "Five minutes, served in a kulhad." },
      ],
      rollout: [
        ["Build", "Month 1", "Templates, tone of voice and one shoot day that produces a month of content."],
        ["Launch", "Month 2", "The 4 p.m. Break goes live every day. Chai Across India starts in Mumbai."],
        ["Grow", "Months 3–12", "Creator collaborations, a 4 p.m. playlist, and the community votes on the next city."],
      ],
      measures: [
        ["2×", "Saves and shares per post"],
        ["+60%", "Followers from organic reach"],
        ["+25%", "Returning website visitors from social"],
        ["365", "Days in a row of 4 p.m. posts"],
      ],
      disclaimer: "A self-initiated concept for a fictional brand, made to show how I approach a brief. Every number on this page is a target, not a result.",
    },

    /* ---------------------------------------------------------------- VOLT */
    {
      slug: "volt-mobility",
      client: "Volt Mobility (fictional brand)",
      title: ["Volt"],
      tag: "Rebrand",
      kind: "Concept",
      discipline: "Brand platform",
      year: "2026",
      type: "Self-initiated concept",
      role: "Brand strategy & verbal identity",
      scope: "Brand platform · Identity direction · Sonic logo · Launch",
      color: { a: "#d9ff3f", onA: "#17260a", panel: "#d9ff3f", onPanel: "#17260a" },
      images: { card: "assets/work/volt-card.webp", hero: "assets/work/volt-hero.webp", detail: "assets/work/volt-detail.webp" },
      heroPos: "78% 50%", // keeps the wheel in frame on tall phone screens
      alt: { hero: "3D render: a scooter wheel with acid-lime spokes and speed lines on a lime background", detail: "3D render: close-up of the wheel hub and lime spokes" },
      line: "Quiet is the new loud.",
      intro: "Volt makes electric scooters for Indian cities. The product was good, but the brand spoke like a spec sheet: range, kWh, charging time. This concept gives it a platform people feel before they calculate.",
      challenge: "Every EV brand talks about range and savings, so they all sound the same. And where loud has always meant powerful, a silent scooter can feel like less of a machine. The job: make Volt’s silence a reason to want one, not a compromise.",
      insight: "Indian streets are loud all day. For the people who ride them, quiet isn’t a lack of power. It’s a luxury.",
      strategy: [
        ["Audience", "First-time EV buyers aged 22–35 in big cities: young professionals and delivery riders who ride every day and feel every bit of the chaos."],
        ["Positioning", "Volt is quiet power: all the pull of a petrol scooter, none of the noise.", true],
        ["Role of the brand", "Turn silence from a doubt into a status symbol, and build the brand’s look, sound and voice around it."],
      ],
      pillars: [
        ["Silence as a feature", "Every touchpoint shows what you get back without engine noise: calls you can take, music you can hear, a city you can actually listen to."],
        ["A brand you can hear", "The scooter is silent, so the brand gets a sound: a soft, rising hum used in ads, in the app and when the scooter starts."],
        ["Lime on the street", "One unmistakable colour, acid lime, on scooters, chargers and helmets, so every Volt on the road works as an ad."],
      ],
      idea: "A brand platform built on one tension: in some of the noisiest cities on earth, the most powerful thing you can do is make less noise.",
      work: [
        { type: "palette", label: "Identity direction", note: "Colour · type · mark", name: "Volt",
          swatches: [["Acid Lime", "#D9FF3F", "#17260a"], ["Volt Green", "#9FDC1F", "#17260a"], ["Night", "#17260A", "#d9ff3f"], ["Paper", "#F3EEE6", "#17260a"]] },
        { type: "billboard", label: "Billboard", note: "Outer Ring Road, Bengaluru",
          kicker: "Volt electric", headline: "The loudest thing about it is the colour.", foot: "Quiet is the new loud.", bg: "#d9ff3f", fg: "#17260a" },
        { type: "posters", label: "Posters", note: "Launch series", posters: [
          { bg: "#d9ff3f", fg: "#17260a", big: "Take the call.", small: "Mid-ride. No shouting." },
          { bg: "#17260a", fg: "#d9ff3f", big: "Hear the city.", small: "Birds included." },
          { bg: "#9fdc1f", fg: "#0e0d0c", big: "Quiet is the new loud.", small: "Volt electric scooters" },
        ] },
        { type: "image", src: "assets/work/volt-detail.webp", label: "Key visual", note: "Made in Blender", caption: "All the pull. None of the noise." },
      ],
      rollout: [
        ["Reveal", "Week 1", "The new look on every scooter, charger and showroom. Launch film: Delhi at rush hour, with the sound switched off."],
        ["Launch", "Months 1–2", "Lime takeovers of billboards in Bengaluru and Pune; the sonic logo on radio, on podcasts and in the app."],
        ["Sustain", "Year 1", "Owner stories: the calls they took and the songs they heard. Lime helmets as a referral reward."],
      ],
      measures: [
        ["+15 pts", "Unprompted brand awareness in launch cities"],
        ["3×", "Test-ride bookings"],
        ["20%", "Sales that come from referrals"],
        ["40%", "People who recognise the sonic logo"],
      ],
      disclaimer: "A self-initiated concept for a fictional brand, made to show how I approach a brief. Every number on this page is a target, not a result.",
    },

    /* ---------------------------------------------------------------- NOISE FEST */
    {
      slug: "noise-fest",
      client: "Noise Fest (fictional festival)",
      title: ["Noise", "Fest"],
      tag: "Culture",
      kind: "Concept",
      discipline: "Experiential",
      year: "2026",
      type: "Self-initiated concept",
      role: "Experience strategy & campaign idea",
      scope: "Experience design · Campaign · Social · Ticketing",
      color: { a: "#8b72ff", onA: "#0e0d0c", panel: "#6b4bff", onPanel: "#f3eee6" },
      images: { card: "assets/work/noise-card.webp", hero: "assets/work/noise-hero.webp", detail: "assets/work/noise-detail.webp" },
      alt: { hero: "3D render: a speaker sending out glowing red and violet rings", detail: "3D render: close-up of a speaker cone ringed in red light" },
      line: "Make noise.",
      intro: "Noise Fest is a music festival fighting for Gen Z’s time against every other festival, gig and screen. This concept stops selling the line-up and starts selling the night people will tell stories about.",
      challenge: "Festival marketing looks the same everywhere: the headliner poster, the countdown, the early-bird offer. Line-ups are getting harder to tell apart, and Gen Z can tell when they’re being sold to. The job: make Noise Fest something you take part in, not just attend.",
      insight: "Nobody remembers the headliner’s setlist. They remember the moment they became part of the show.",
      strategy: [
        ["Audience", "18–26-year-olds who’d rather make content than watch it, and pick their plans by the story they’ll get to tell."],
        ["Positioning", "The festival where the crowd is the line-up.", true],
        ["Role of the brand", "Hand the mic to the audience before, during and after the festival, so everyone leaves with a story that’s theirs."],
      ],
      pillars: [
        ["The Open Stage", "One stage programmed by fans: anyone can apply, the crowd votes, and the winners play between the headliners."],
        ["The Noise Wall", "A giant LED wall that turns the crowd’s cheering into live visuals. The louder you are, the bigger your night looks."],
        ["The Morning After", "Opt-in wristbands remember your night, the sets you saw and the friends you met, and send you a recap film the next morning."],
      ],
      idea: "From a festival you buy a ticket for to a festival you play a part in. Every piece of communication invites people to add their noise.",
      work: [
        { type: "posters", label: "Posters", note: "Announcement series", posters: [
          { bg: "#6b4bff", fg: "#f3eee6", big: "Headliner: You.", small: "Open Stage applications are live" },
          { bg: "#ff3b1f", fg: "#0e0d0c", big: "Louder.", small: "The Noise Wall is listening" },
          { bg: "#0e0d0c", fg: "#f3eee6", big: "Make noise.", small: "2 days · 4 stages · 1 crowd" },
        ] },
        { type: "band", label: "Wristband", note: "Opt-in · remembers your night", name: "Noise", fields: ["Access: all noise", "Wristband #0427", "Recap: on"] },
        { type: "phone", label: "The morning-after film", note: "Sent at 9 a.m.", screen: "recap", html: `
          <div class="ph-app ph-recap">
            <div class="ph-top mono"><span>Noise Fest</span><span>Your night</span></div>
            <p class="ph-recap__big">Your night, replayed.</p>
            <ul class="ph-recap__stats">
              <li><b>6</b><span>sets</span></li><li><b>14,280</b><span>steps</span></li>
              <li><b>11:42 PM</b><span>loudest cheer</span></li><li><b>3</b><span>new friends</span></li>
            </ul>
            <p class="ph-recap__play mono">▶ Play your recap</p>
          </div>`,
          sideTitle: "Made to be shared", sideText: "A 30-second recap of your night, ready by breakfast. Every share is an ad for next year, made by the people who were there." },
        { type: "image", src: "assets/work/noise-detail.webp", label: "Key visual", note: "Made in Blender", caption: "Turn it up. The crowd is the line-up." },
      ],
      rollout: [
        ["Call", "8 weeks out", "Open Stage applications go live. Fans post their auditions and the crowd votes."],
        ["Build", "4 weeks out", "The winners go on the poster, in the same type size as the headliners."],
        ["Live", "Festival weekend", "The Noise Wall, the Open Stage and next-morning recap films that fill everyone’s feeds."],
      ],
      measures: [
        ["5,000", "Open Stage applications"],
        ["30%", "Tickets sold before the line-up is announced"],
        ["60%", "Attendees who share their recap film"],
        ["2×", "Earned social reach against last year"],
      ],
      disclaimer: "A self-initiated concept for a fictional festival, made to show how I approach a brief. Every number on this page is a target, not a result.",
    },
  ];
})();

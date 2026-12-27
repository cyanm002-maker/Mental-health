type SeedMessage = {
  room: string;
  handle: string;
  body: string;
  minutesAgo: number;
  note?: string;
  status?: "visible" | "held" | "hidden";
  report?: { place: string; reason: string; status: "pending" | "escalated" };
};

/** `first-year` is deliberately left without messages: it shows the empty-room state. */
export const SEED_MESSAGES: SeedMessage[] = [
  { room: "exams", handle: "Slow Heron 41", minutesAgo: 58, body: "Signals paper is on Thursday and I have read the same page four times. Is anyone else just staring at it?" },
  { room: "exams", handle: "Patient Jamun 22", minutesAgo: 54, body: "Yes. I switched to old question papers instead of the textbook. Doing two bad answers felt better than reading one more chapter." },
  { room: "exams", handle: "Late Lantern 67", minutesAgo: 47, note: "Academic failure", body: "I failed this course last year. Sitting it again with juniors is strange, but nobody has said a word about it. I built that up in my head for months." },
  { room: "exams", handle: "Slow Heron 41", minutesAgo: 44, body: "Thank you for saying that. I think the failing part is what I'm actually scared of, not the paper." },
  { room: "exams", handle: "Mild Ferry 18", minutesAgo: 12, body: "Closing the laptop at 11 tonight whatever happens. Saying it here so I do it." },
  { room: "exams", handle: "Patient Jamun 22", minutesAgo: 9, body: "Same. 11 it is." },

  { room: "placements", handle: "Plain Kite 35", minutesAgo: 95, body: "Fourth company this month where I cleared the test and then heard nothing. The silence is worse than a no." },
  { room: "placements", handle: "Open River 73", minutesAgo: 88, body: "I started writing down what each round asked me. It's the only part of this I get to keep." },
  { room: "placements", handle: "Small Teacup 50", minutesAgo: 71, note: "Panic or anxiety", body: "I froze in the group discussion today. Heart racing, could not say one sentence. Walked around the ground for an hour after." },
  { room: "placements", handle: "Plain Kite 35", minutesAgo: 66, body: "The walk was a good call. It happened to me in August and the next one was ordinary." },
  { room: "placements", handle: "Loose Sparrow 29", minutesAgo: 25, body: "If you can't clear one aptitude test maybe engineering was the wrong choice for you.", report: { place: "Placement season", reason: "Unkind or targeting someone", status: "pending" } },

  { room: "family-pressure", handle: "Warm Gulmohar 14", minutesAgo: 130, body: "My father asks about rank before he asks if I ate. I know he worries. It still lands the same way." },
  { room: "family-pressure", handle: "Distant Window 62", minutesAgo: 118, note: "Family conflict", body: "I told them I don't want to sit for the civil services exam. Two weeks of short calls since. Not sorry I said it, but it's heavy." },
  { room: "family-pressure", handle: "Warm Gulmohar 14", minutesAgo: 109, body: "Short calls are still calls. Mine took about a month to go back to normal." },

  { room: "library", handle: "Still Mynah 38", minutesAgo: 33, body: "Second floor, been here since 9. Going down to the steps for ten minutes if anyone needs a reason to do the same." },
  { room: "library", handle: "Early Peepal 81", minutesAgo: 30, body: "That was the reason I needed." },
  { room: "library", handle: "Soft Bulbul 46", minutesAgo: 6, body: "It's cooler outside now. The steps are nice." },

  { room: "canteen", handle: "Kind Monsoon 55", minutesAgo: 40, body: "Ate at 4 pm because I didn't want to sit alone at lunch. Reading this from the corner table." },
  { room: "canteen", handle: "Steady Banyan 27", minutesAgo: 36, body: "The corner table is the best one. I eat at odd times too, it's quieter." },

  { room: "hostel", handle: "Quiet Ferry 90", minutesAgo: 75, body: "First festival away from home. Everyone on my floor went back and the corridor is very quiet." },
  { room: "hostel", handle: "Early Neem 33", minutesAgo: 70, body: "I stayed back as well. Common room has the kettle on, no talking required." },
  { room: "hostel", handle: "Late Heron 12", minutesAgo: 20, status: "held", body: "I can't see the point of any of this since the backlog list came out. I haven't told anyone at home.", report: { place: "Hostel corridor", reason: "I am worried about this person", status: "escalated" } },
];

type SeedStory = {
  title: string;
  setback: string;
  takeaway: string;
  category: string;
  triggers: string[];
  pending?: boolean;
};

export const SEED_STORIES: SeedStory[] = [
  { title: "Three backlogs and a very long summer", category: "exams", triggers: ["Academic failure"], setback: "I failed three papers in second year and told my family it was one. I spent June avoiding my own phone and studying nothing, because opening the book meant admitting the number.", takeaway: "Telling one person the real number was harder than all three re-sits. After that I did one paper at a time and cleared the last in December." },
  { title: "Rejected by eleven companies, then I stopped counting", category: "placements", triggers: [], setback: "I kept a spreadsheet of rejections. By the eleventh I was opening it more often than my resume.", takeaway: "I deleted the sheet and kept a list of questions I had learned to answer instead. The twelfth company asked me two of them." },
  { title: "The project that never ran on demo day", category: "projects", triggers: [], setback: "Eight months on a drone that did not lift off in front of the panel. My teammate cried in the corridor and I made a joke, which made it worse.", takeaway: "We wrote up exactly why it failed. That report got us a better grade than the demo would have, and I apologised about the joke." },
  { title: "I changed branches and lost a year", category: "family", triggers: ["Family conflict"], setback: "Moving from mechanical to design meant repeating first year. At home it was called the wasted year, usually during dinner.", takeaway: "I asked my mother to visit the studio. She didn't agree with me afterwards, but she stopped calling it wasted." },
  { title: "Nobody to sit with until October", category: "belonging", triggers: [], setback: "My Hindi was poor and my English was worse out loud. For ten weeks I ate in my room and told my sister I had lots of friends.", takeaway: "I joined the lights crew for the college play because it involved no talking. It turned out crews talk all the time." },
  { title: "The scholarship I lost by 0.2", category: "exams", triggers: ["Money worries", "Academic failure"], setback: "My GPA fell just under the cut-off in the semester my father was ill. I assumed the decision was final and began looking at leaving.", takeaway: "The advising desk had a hardship form that I found out about from a senior. Ask before you decide that something is over." },
  { title: "I froze in my first interview", category: "placements", triggers: ["Panic or anxiety"], setback: "They asked me to introduce myself and I said my name twice. I remember the clock and nothing else. I skipped the next two interviews on purpose.", takeaway: "I practised only the first thirty seconds, out loud, with a friend from peer hours. Getting past the opening was most of it.", pending: true },
];

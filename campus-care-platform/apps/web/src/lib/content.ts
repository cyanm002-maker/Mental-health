export const HELPLINE = {
  name: "Tele-MANAS",
  number: "14416",
  alt: "1800-891-4416",
  altTel: "18008914416",
  emergency: "112",
} as const;

export const TAGS = [
  { id: "exams", label: "Exams" },
  { id: "placements", label: "Placements" },
  { id: "family", label: "Family pressure" },
  { id: "hostel", label: "Hostel life" },
  { id: "sleep", label: "Sleep" },
] as const;
export type TagId = (typeof TAGS)[number]["id"];

export type Room = {
  slug: string;
  name: string;
  about: string;
  prompt: string;
  tags: TagId[];
  place?: { label: string; image: string; alt: string; line: string };
};

export const ROOMS: Room[] = [
  {
    slug: "exams",
    name: "Exams and backlogs",
    about: "Revision, results, re-sits, and the days in between.",
    prompt: "What is one thing you are allowed to not finish today?",
    tags: ["exams", "sleep"],
  },
  {
    slug: "placements",
    name: "Placement season",
    about: "Shortlists, silence from recruiters, and other people's offers.",
    prompt: "What did you do this week that no offer letter would show?",
    tags: ["placements"],
  },
  {
    slug: "family-pressure",
    name: "Family pressure",
    about: "Expectations, phone calls home, and choosing your own course.",
    prompt: "What do you wish they had asked instead?",
    tags: ["family", "placements"],
  },
  {
    slug: "library",
    name: "Library steps",
    about: "For people stepping out between two long sittings.",
    prompt: "How long have you been sitting? Would ten minutes outside help?",
    tags: ["exams", "sleep"],
    place: {
      label: "Central Library",
      image: "/images/library.jpg",
      alt: "Painting of a library desk beside a tall open window",
      line: "Taking a break from the desk?",
    },
  },
  {
    slug: "canteen",
    name: "Canteen table",
    about: "Small talk, big talk, or just reading along over chai.",
    prompt: "What was the best ordinary thing about today?",
    tags: ["hostel", "placements"],
    place: {
      label: "Main Canteen",
      image: "/images/canteen.jpg",
      alt: "Painting of an empty canteen table with steel tumblers and a glass of chai",
      line: "Eating alone today? You have company here.",
    },
  },
  {
    slug: "hostel",
    name: "Hostel corridor",
    about: "Homesickness, roommates, and evenings that feel long.",
    prompt: "What do you miss from home this week?",
    tags: ["hostel", "family", "sleep"],
    place: {
      label: "Hostel Block C",
      image: "/images/hostel.jpg",
      alt: "Painting of a hostel corridor at dusk with one lit window",
      line: "Awake later than you meant to be?",
    },
  },
  {
    slug: "first-year",
    name: "First year, first weeks",
    about: "New city, new language, new everything.",
    prompt: "What took you longer to find than you expected?",
    tags: ["hostel", "family"],
  },
];
export const roomBySlug = (slug: string) => ROOMS.find((r) => r.slug === slug);

export const CONTENT_NOTES = [
  "Family conflict",
  "Academic failure",
  "Money worries",
  "Panic or anxiety",
  "Loss or grief",
] as const;

export const CATEGORIES = [
  { id: "exams", label: "Exams" },
  { id: "placements", label: "Placements" },
  { id: "family", label: "Family" },
  { id: "projects", label: "Projects" },
  { id: "belonging", label: "Belonging" },
] as const;
export const categoryLabel = (id: string) => CATEGORIES.find((c) => c.id === id)?.label ?? id;

export const REPORT_REASONS = [
  "Unkind or targeting someone",
  "Shares someone's identity",
  "I am worried about this person",
  "Spam or selling something",
] as const;

export const MOODS = ["Overwhelmed", "Flat", "Restless", "Lonely", "Okay, just talking"] as const;

export type Resource = {
  id: string;
  kind: "counsellor" | "peer";
  name: string;
  role: string;
  where: string;
  mode: ("In person" | "Phone" | "Video")[];
  languages: string[];
  /** 0 = Sunday. Times are 24h decimal in IST. */
  hours: { days: number[]; from: number; to: number }[];
  hoursLabel: string;
  contact: string;
  goodFor: string;
};

export const RESOURCES: Resource[] = [
  {
    id: "nair",
    kind: "counsellor",
    name: "Dr. Meera Nair",
    role: "Campus counsellor",
    where: "Student Centre, Room 204",
    mode: ["In person", "Video"],
    languages: ["English", "Malayalam", "Hindi"],
    hours: [{ days: [1, 2, 3, 4, 5], from: 10, to: 17 }],
    hoursLabel: "Mon to Fri, 10 am to 5 pm",
    contact: "Campus ext. 204",
    goodFor: "Ongoing low mood, exam panic, or anything you want to say to a professional.",
  },
  {
    id: "sheikh",
    kind: "counsellor",
    name: "Arif Sheikh",
    role: "Campus counsellor",
    where: "Health Centre, first floor",
    mode: ["In person", "Phone"],
    languages: ["English", "Hindi", "Urdu", "Marathi"],
    hours: [
      { days: [1, 3, 5], from: 14, to: 20 },
      { days: [6], from: 10, to: 13 },
    ],
    hoursLabel: "Mon, Wed, Fri, 2 to 8 pm. Sat, 10 am to 1 pm",
    contact: "Campus ext. 118",
    goodFor: "Family expectations, changing course, and evening appointments.",
  },
  {
    id: "academic",
    kind: "counsellor",
    name: "Academic advising desk",
    role: "Faculty advisers",
    where: "Admin Block, Counter 6",
    mode: ["In person", "Phone"],
    languages: ["English", "Hindi", "Tamil"],
    hours: [{ days: [1, 2, 3, 4, 5], from: 9.5, to: 16.5 }],
    hoursLabel: "Mon to Fri, 9:30 am to 4:30 pm",
    contact: "Campus ext. 160",
    goodFor: "Backlogs, attendance shortage, re-evaluation, and leave of absence.",
  },
  {
    id: "peer-evening",
    kind: "peer",
    name: "Evening peer hours",
    role: "Trained student listeners",
    where: "Library annexe, Room 3",
    mode: ["In person"],
    languages: ["English", "Hindi", "Telugu"],
    hours: [{ days: [1, 2, 3, 4], from: 18, to: 21 }],
    hoursLabel: "Mon to Thu, 6 to 9 pm",
    contact: "Walk in, no booking",
    goodFor: "Talking to someone close to your age who will mostly listen.",
  },
  {
    id: "peer-hostel",
    kind: "peer",
    name: "Hostel tea hour",
    role: "Senior residents",
    where: "Hostel Block C, common room",
    mode: ["In person"],
    languages: ["English", "Hindi", "Bengali", "Tamil"],
    hours: [{ days: [0, 6], from: 17, to: 19 }],
    hoursLabel: "Sat and Sun, 5 to 7 pm",
    contact: "Walk in, no booking",
    goodFor: "Homesickness, roommate trouble, or not wanting to eat alone.",
  },
  {
    id: "peer-placement",
    kind: "peer",
    name: "Placement debrief circle",
    role: "Final-year volunteers",
    where: "Seminar Hall 2, or by video",
    mode: ["In person", "Video"],
    languages: ["English", "Kannada", "Hindi"],
    hours: [{ days: [3, 6], from: 19, to: 20.5 }],
    hoursLabel: "Wed and Sat, 7 to 8:30 pm",
    contact: "Walk in, no booking",
    goodFor: "The evening after a rejection, with people who had the same evening.",
  },
];

export const DEMO_ACCOUNTS = [
  { role: "moderator", loginId: "moderator-01", code: "quiet-review" },
  { role: "counsellor", loginId: "counsellor-01", code: "open-door" },
  { role: "student", loginId: "student-01", code: "own-pace" },
] as const;
export type Role = (typeof DEMO_ACCOUNTS)[number]["role"];

export type Message = {
  id: number;
  handle: string;
  body: string;
  contentNote: string | null;
  createdAt: string;
  mine: boolean;
};
export type Story = {
  id: number;
  title: string;
  setback: string;
  takeaway: string;
  category: string;
  triggers: string[];
  status: string;
};
export type QueueItem = {
  id: number;
  targetType: string;
  place: string;
  reason: string;
  preview: string;
  status: string;
  outcome: string | null;
  createdAt: string;
  audit: { id: number; role: string; action: string; note: string | null; createdAt: string }[];
};
export type SlotRequest = {
  id: number;
  resourceId: string;
  preferred: string;
  status: string;
  createdAt: string;
  loginId: string;
};

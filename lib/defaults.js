// Default questions for a new event. You can change any of these later in
// the admin dashboard (or ask WorkBuddy to update the event's config.json).

export const DEFAULT_THEME = "tech";

export const DEFAULT_THANK_YOU = "Your information has been recorded. Thank you!";

export const DEFAULT_CONSENT_TEXT =
  "All information collected will be used solely for the purposes of the UTP STLELAB Club and will not be shared with any third parties.";

export const DEFAULT_QUESTIONS = [
  {
    id: "fullName", label: "Full Name", type: "text", required: true,
    uppercase: true, pattern: "^[A-Z][A-Z .'-]*$",
    placeholder: "YOUR NAME IN CAPITAL LETTERS",
    hint: "Capital letters only, e.g. ALI BIN ABU",
  },
  {
    id: "studentId", label: "Student ID", type: "text", required: true,
    pattern: "^\\d+$", placeholder: "e.g. 2101234", hint: "Numbers only",
    numericOnly: true,
  },
  {
    id: "utpEmail", label: "UTP Email", type: "email", required: true,
    pattern: "^[^\\s@]+@utp\\.edu\\.my$",
    placeholder: "yourname@utp.edu.my", hint: "Must end with @utp.edu.my",
  },
  {
    id: "contactNumber", label: "Contact Number", type: "tel", required: true,
    prefix: "+60", pattern: "^\\+60\\d{8,10}$",
    placeholder: "123456789", hint: "Malaysia number without the leading +60",
  },
  {
    id: "yearCourse", label: "Year and Course", type: "text", required: true,
    placeholder: "e.g. First Year First Sem in EE",
  },
  {
    id: "department", label: "Departments", type: "select", required: true,
    options: [
      ["Executive", "Executive"], ["Technical", "Technical"],
      ["Media & Promotion", "Media & Promotion"], ["Logistics", "Logistics"],
      ["Secretariat", "Secretariat"], ["Finance", "Finance"],
    ],
  },
  {
    id: "position", label: "Position", type: "select", required: true,
    options: [
      ["Chairperson", "Chairperson"], ["Vice Chairperson", "Vice Chairperson"],
      ["Secretary", "Secretary"], ["Treasurer", "Treasurer"],
      ["Head", "Head"], ["Member", "Member"],
    ],
  },
  {
    id: "consent", label: "Consent", type: "consent", required: true,
    consentText: DEFAULT_CONSENT_TEXT,
  },
];

export const THEMES = [
  ["tech", "Dark technology (particles + reticle cursor)"],
  ["cny", "CNY red & gold"],
  ["minimal", "Clean light"],
];

export function newEventConfig(slug, title, description = "", theme = DEFAULT_THEME, logo = "") {
  return {
    slug,
    title,
    description,
    theme,
    logo,
    active: true,
    thankYouMessage: DEFAULT_THANK_YOU,
    privacyNotice: DEFAULT_CONSENT_TEXT,
    questions: structuredClone(DEFAULT_QUESTIONS),
    createdAt: new Date().toISOString(),
  };
}

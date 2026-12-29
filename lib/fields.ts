import { type Kind, difficulties, statuses, priorities } from "./model";
export const views = [
  "Tree",
  "Outline",
  "Domains",
  "Table",
  "Graph",
  "Board",
  "Focus",
];
export const fields: Partial<Record<Kind, string>> = {
  Profile:
    "experience education role start end hours weekly method specialty knowledge certifications zone theme dateFormat weekStart minimum priority weighting skipped archives intervals auto focus shortBreak longBreak notifications muted quietStart quietEnd view sidebar custom tags labels",
  Resource:
    "url description platform author type difficulty minutes access price language rating notes verification last",
  Lab: "platform url difficulty minutes actual attempts hints mode outcomes tools body findings remediation lessons revisit",
  Note: "folder pin",
  Revision: "minutes last recall step notes",
  Flashcard: "deck type difficulty answer last recall step",
  Question: "type difficulty choices answer explanation pass",
  Interview: "role difficulty answer personal confidence last",
  Project:
    "description objective scope authorization skills technologies tasks milestones start repo website findings lessons resume ready",
  Certification:
    "provider website role difficulty objectives prerequisite experience start progress resources scores booking cost result expiry renewal verification",
  Job: "company description url location arrangement skills salary applied deadline resume recruiter interview followUp notes",
  Skill: "level target evidence last notes",
  Goal: "metric target start notes",
  Task: "plan priority minutes type dependency notes reason",
  Session: "date minutes type notes",
  Plan: "start end hours weekly rest availability scope specialty",
  Attempt: "date score body",
  Review: "date recall notes",
  Event: "date action",
  Version: "date body",
};
export const nodeFields =
  "parent description objective prerequisite priority difficulty minutes weight level start requirements notes";
export const dueKinds = [
  "Task",
  "Lab",
  "Revision",
  "Interview",
  "Flashcard",
  "Certification",
  "Project",
  "Goal",
  "Job",
  "Question",
];
export const opts: Record<string, string[]> = {
  difficulty: difficulties,
  priority: priorities,
  level: ["0", "1", "2", "3", "4", "5"],
  theme: ["Dark", "Light", "System"],
  weekStart: ["Monday", "Sunday"],
  skipped: ["Exclude", "Include"],
  archives: ["Exclude", "Include"],
  weighting: ["Count", "Minutes", "Custom"],
  sidebar: ["Expanded", "Compact"],
  view: views,
  access: ["Unknown", "Free", "Paid"],
  arrangement: ["Remote", "Hybrid", "On-site"],
  mode: ["Guided", "Independent"],
  metric: [
    "Subtopic",
    "Session",
    "Lab",
    "Review",
    "Attempt",
    "Certification",
    "Job",
    "Project",
    "Task",
  ],
  auto: ["On", "Off"],
  notifications: ["On", "Off"],
  dateFormat: ["YYYY-MM-DD", "DD/MM/YYYY", "MM/DD/YYYY"],
  pin: ["Yes", "No"],
  ready: ["Yes", "No"],
  revisit: ["Yes", "No"],
};
export const choices: Partial<Record<Kind, string[]>> = {
  Task: ["Theory", "Practice", "Revision", "Assessment", "Milestone"],
  Resource: [
    "Video",
    "YouTube playlist",
    "Course",
    "Documentation",
    "Article",
    "Book",
    "PDF",
    "Practical lab",
    "CTF challenge",
    "GitHub repository",
    "Cheat sheet",
    "Certification material",
    "Other",
  ],
  Session: [
    "Theory",
    "Practical",
    "Revision",
    "Stopwatch",
    "Countdown",
    "Pomodoro",
    "Break",
  ],
  Flashcard: [
    "Question",
    "Definition",
    "Comparison",
    "Scenario",
    "Code",
    "Image",
  ],
  Question: [
    "Single choice",
    "Multiple select",
    "True or false",
    "Short answer",
    "Scenario",
    "Practical checklist",
    "Mock interview",
  ],
};
export const states: Partial<Record<Kind, string[]>> = {
  Job: [
    "Saved",
    "Preparing",
    "Applied",
    "Assessment",
    "Interview scheduled",
    "Interview completed",
    "Offer received",
    "Rejected",
    "Withdrawn",
    "Closed",
  ],
  Lab: [
    "Not started",
    "In progress",
    "Stuck",
    "Completed with guidance",
    "Completed independently",
    "Revisit required",
  ],
  Plan: ["Active", "Paused", "Completed"],
  Certification: [
    "Not started",
    "Preparing",
    "Booked",
    "Earned",
    "Failed",
    "Expired",
  ],
  Project: ["Template", "Planned", "In progress", "Completed", "On hold"],
  Resource: ["Not started", "Queued", "In progress", "Completed"],
  Revision: ["Scheduled", "Completed"],
  Interview: ["Not started", "Practising", "Ready"],
  Session: ["Completed", "Active"],
};
export const labels: Record<string, string> = {
  title: "Title",
  parent: "Parent node",
  link: "Linked item",
  level: "Self-rated proficiency (0–5)",
  hours: "Daily study hours",
  weekly: "Weekly hours",
  minimum: "Minutes to qualify for streak",
  method: "Preferred learning method",
  knowledge: "Existing technical knowledge",
  specialty: "Preferred specialization",
  zone: "Time zone",
  intervals: "Review intervals in days",
  auto: "Automatic reviews",
  focus: "Focus minutes",
  custom: "Custom statuses, comma separated",
  labels: "Priority labels (P1, P2, P3)",
  rest: "Rest days (0 Sun – 6 Sat, comma separated)",
  availability: "Hours by day, Sunday first (e.g. 1,2,2,2,2,2,1)",
  due: "Due date",
  start: "Start date",
  end: "Target date",
  actual: "Actual minutes",
  last: "Last practised",
  pass: "Pass percentage",
  choices: "Choices, one per line",
  body: "Write-up",
  access: "Pricing",
  muted: "Muted record types, comma separated",
  minutes: "Estimated minutes",
  reason: "Skip reason",
  repo: "Repository URL",
  url: "URL",
  pin: "Pin to top",
  weight: "Custom weight",
  metric: "Goal metric (sessions in hours)",
  target: "Target",
  step: "Review stage",
  answer: "Answer",
  interview: "Interview date",
  followUp: "Follow-up date",
};
export const long =
  "description objective authorization requirements body notes findings choices answer personal explanation lessons evidence remediation objectives resume tasks milestones".split(
    " ",
  );
export const defaultStates = statuses;
export const templates: Record<string, string> = {
  "Concept explanation": "Definition|Examples|How it works|References",
  "Vulnerability analysis":
    "Vulnerability name|Definition|Root cause|Impact|Preconditions|Authorized lab observations|Detection|Prevention|Remediation|References|Related topics",
  "Security tool reference": "Purpose|Inputs|Outputs|Limitations",
  "Practical lab write-up":
    "Authorization|Objective|Observations|Evidence|Lessons",
  "Penetration testing report":
    "Scope|Authorization|Executive summary|Findings|Remediation|Retest",
  "Incident investigation": "Timeline|Indicators|Containment|Recovery",
  "Digital forensics investigation":
    "Scope|Chain of custody|Evidence|Conclusion",
  "Security architecture review":
    "Assets|Trust boundaries|Controls|Residual risk",
  "Interview preparation": "Question|My answer|Feedback",
  "Daily learning summary":
    "What did I learn today?|What did I find difficult?|What practical work did I complete?|What should I revise?|What should I improve tomorrow?",
};
export const template = (title: string) =>
  templates[title]
    ?.split("|")
    .map((h) => "## " + h + "\n\n")
    .join("\n") || "";

import { readFileSync } from "node:fs";
import { Row, make, today, shift } from "./model";
import { schedule } from "./plan";
import links from "@/data/links.json";
const extra: Record<number, string> = {
  1: "Security decision making|Asset valuation|Risk ownership|Control effectiveness",
  2: "Network resilience|Redundant paths|DNS failover|Load balancing",
  3: "Access reviews|Dormant accounts|Permission recertification|Offboarding checks",
  4: "Automation reliability|Dry runs|Input contracts|Safe retries",
  5: "Key lifecycle|Key rotation|Key revocation|Key escrow policy",
  10: "SOC quality|Mean time to acknowledge|Alert backlog|Analyst handover",
  12: "Recovery testing|Restore drills|Recovery acceptance criteria|Failback planning",
  15: "Cloud governance|Account separation|Policy inheritance|Billing alerts",
  17: "Secure design review|Abuse cases|Design assumptions|Security acceptance criteria",
  19: "Vendor assurance|Supplier inventory|Contractual safeguards|Exit plans",
  22: "Career communication|STAR examples|Portfolio walkthrough|Interview follow-up",
};
export function curriculum() {
  const rows: Row[] = [],
    domains: Row[] = [];
  let d = 0,
    domain: Row,
    topic: Row,
    category: Row,
    previous: Row | undefined;
  function add(
    kind: Row["kind"],
    title: string,
    parent = "",
    attrs: Record<string, string> = {},
  ) {
    const r = make(kind, title, {
      parent,
      order: String(rows.length),
      ...attrs,
    });
    rows.push(r);
    return r;
  }
  function group(title: string) {
    topic = add("Topic", title, domain.id, {
      description:
        "Study " + title + " in the context of " + domain.title + ".",
    });
    previous = undefined;
  }
  function leaf(title: string) {
    const advanced =
      /advanced|reverse engineering|kubernetes|red team|fuzz|post-quantum|smuggling|assembly|forensics|kernel/i.test(
        topic.title + " " + title,
      );
    const basic =
      /fundamentals|principles|terminology|career|governance|methodology|threats|network protocols/i.test(
        topic.title,
      ) ||
      d <= 4 ||
      !previous;
    const essential =
      basic ||
      !previous ||
      /authorization|logging|identity|injection|authentication|monitoring|recovery|permissions|hardening/i.test(
        title,
      );
    const practice =
      /analysis|report|review|testing|practice|project|configuration|management|validation/i.test(
        title,
      );
    const item = add("Subtopic", title, topic.id, {
      priority: essential ? "P1" : advanced ? "P3" : "P2",
      difficulty: advanced ? "Advanced" : basic ? "Beginner" : "Intermediate",
      minutes: String((advanced ? 60 : basic ? 20 : 35) + (practice ? 15 : 0)),
      prerequisite: previous && !essential ? previous.id : "",
      description: topic.title + " · " + domain.title,
      objective: advanced
        ? "Evaluate the risks associated with " +
          title +
          " and document controls and evidence in an authorized setting."
        : basic
          ? "Explain " +
            title +
            " in your own words and give an example from " +
            domain.title +
            "."
          : "Relate " +
            title +
            " to a defensive decision and explain how to check the outcome.",
      ...(practice ? {} : { na3: "1", na4: "1" }),
    });
    if (!previous) previous = item;
  }
  function finish() {
    if (extra[d]) {
      const [name, ...items] = extra[d].split("|");
      group(name);
      items.forEach(leaf);
    }
  }
  for (const l of readFileSync(
    process.cwd() + "/data/curriculum.md",
    "utf8",
  ).split(/\r?\n/)) {
    if (l.startsWith("## DOMAIN")) {
      finish();
      d++;
      const cat: Record<number, string> = {
        1: "Core foundations",
        6: "Security assessment",
        10: "Defence & investigation",
        15: "Engineering & architecture",
        19: "Risk & emerging technology",
        22: "Professional development",
      };
      if (cat[d]) category = add("Category", cat[d]);
      domain = add("Domain", l.split(" — ")[1], category!.id, {
        number: String(d),
        description:
          "Explore the core concepts and practical skills of " +
          l.split(" — ")[1] +
          ".",
      });
      domains.push(domain);
    } else if (l.startsWith("### ")) group(l.slice(4));
    else if (l.startsWith("- ")) {
      leaf(l.slice(2));
      if (l.includes("OSI model"))
        "Physical|Data link|Network|Transport|Session|Presentation|Application"
          .split("|")
          .forEach((x) => leaf("OSI · " + x + " layer"));
    }
  }
  finish();
  return { rows, domains };
}
const bank = [
  [
    "Which security property concerns unauthorized disclosure?",
    "Confidentiality",
    "Integrity",
    "Availability",
    "Confidentiality limits who can read the information.",
  ],
  [
    "Which property concerns unauthorized modifications?",
    "Integrity",
    "Availability",
    "Confidentiality",
    "Integrity concerns the accuracy and completeness of data.",
  ],
  [
    "Which principle limits permissions to what a task requires?",
    "Least privilege",
    "Redundancy",
    "Availability",
    "Only permissions required for the assigned work are granted.",
  ],
  [
    "Which protocol resolves domain names to IP addresses?",
    "DNS",
    "DHCP",
    "SMTP",
    "DNS address records map names to IP addresses.",
  ],
  [
    "Which protocol provides a reliable ordered byte stream?",
    "TCP",
    "UDP",
    "ICMP",
    "TCP sequences bytes and retransmits missing data.",
  ],
  [
    "Do two passwords alone constitute two different authentication factors?",
    "No",
    "Yes",
    "",
    "Both passwords are knowledge factors.",
  ],
  [
    "Which control helps prevent SQL injection?",
    "Parameterized queries",
    "Longer session duration",
    "More detailed errors",
    "Parameter binding separates values from the SQL statement.",
  ],
  [
    "What should be established before any security assessment?",
    "Written authorization and scope",
    "Public disclosure",
    "An executive summary",
    "Authorization defines the boundaries of permitted work.",
  ],
];
export function seed(zone = "UTC", name = "Learner") {
  const { rows, domains } = curriculum();
  const date = today(zone),
    end = shift(date, 29);
  function add(
    k: Row["kind"],
    title: string,
    d = 0,
    props: Record<string, string> = {},
  ) {
    const r = make(k, title, {
      order: String(rows.length),
      link: domains[d - 1]?.id || "",
      ...props,
    });
    rows.push(r);
    return r;
  }
  const plan = add("Plan", "30-Day Foundations", 0, {
    start: date,
    end,
    hours: "2",
    scope: "Foundation",
    status: "Active",
  });
  add("Profile", name, 0, {
    zone,
    start: date,
    end,
    hours: "2",
    weekly: "14",
    minimum: "1",
    intervals: "1,3,7,14,30",
    theme: "Dark",
    focus: "25",
    shortBreak: "5",
    longBreak: "15",
    activePlan: plan.id,
    weighting: "Count",
    view: "Tree",
    priority: "P1",
    education: "Computer Science",
    experience: "Beginner",
    onboarded: "1",
  });
  "TryHackMe|Hack The Box Academy|PortSwigger Web Security Academy|LetsDefend|CyberDefenders|OverTheWire|pwn.college|CryptoHack|Cisco Skills for All|OWASP|MITRE ATT&CK|MITRE ATLAS|APIsec University|Microsoft Learn|AWS Skill Builder|Google Cloud training|NIST|Professor Messer|NetworkChuck|David Bombal|The Cyber Mentor|John Hammond|LiveOverflow|IppSec|HackerSploit|Simply Cyber|freeCodeCamp"
    .split("|")
    .forEach((title, i) =>
      add(
        "Resource",
        title,
        [
          1, 6, 7, 10, 13, 3, 4, 5, 2, 7, 11, 21, 8, 3, 15, 15, 19, 1, 2, 2, 6,
          14, 4, 6, 6, 22, 4,
        ][i],
        {
          url: links[i],
          platform: title,
          type: "Other",
          verification: [0, 8, 22, 24].includes(i)
            ? "Unverified"
            : "Directory checked",
        },
      ),
    );
  "Complete web application VAPT assessment|API security assessment|Network traffic analysis|SOC incident investigation|Digital forensics investigation|Python security automation toolkit|DevSecOps security pipeline|Cloud security assessment|Threat detection engineering project|Integrated Red Team and Blue Team security lab|Secure application architecture review|Existing software application security assessment"
    .split("|")
    .forEach((title, i) =>
      add("Project", title, [7, 8, 2, 10, 13, 4, 16, 15, 18, 18, 17, 17][i], {
        status: "Template",
        scope: "Document authorization and boundaries before practical work.",
      }),
    );
  "ISC2 Certified in Cybersecurity|CompTIA Security+|CompTIA Network+|eJPT|CEH|BTL1|SC-200|BSCP|PNPT|OSCP|OSEP|CISSP|CCSP|CISM|AWS Certified Security – Specialty|Microsoft Azure credentials"
    .split("|")
    .forEach((title, i) => {
      const n = [
        27, 28, 28, 29, 30, 31, 32, 33, 34, 35, 35, 27, 27, 36, 37, 32,
      ][i];
      add("Certification", title, 0, {
        website: links[n],
        provider: new URL(links[n]).hostname,
        verification: [28, 34, 36].includes(n)
          ? "Unverified"
          : "Provider checked",
      });
    });
  "Networking|Linux|Windows|Active Directory|Python|Cryptography|Ethical hacking|Web penetration testing|API security|Mobile security|SOC|SIEM|Threat hunting|Incident response|Digital forensics|Malware analysis|Cloud security|DevSecOps|Container security|IAM|Security architecture|GRC|AI security"
    .split("|")
    .forEach((title, i) =>
      add(
        "Skill",
        title,
        [
          2, 3, 3, 3, 4, 5, 6, 7, 8, 9, 10, 10, 11, 12, 13, 14, 15, 16, 16, 17,
          17, 19, 21,
        ][i],
        {
          target: "4",
          level: "0",
          link:
            rows.find(
              (r) =>
                r.kind === "Topic" &&
                r.title ===
                  ({
                    Linux: "Linux fundamentals",
                    Windows: "Windows fundamentals",
                    IAM: "Identity and access management",
                    "Container security": "Docker security",
                  }[title] || title),
            )?.id ||
            domains[
              [
                2, 3, 3, 3, 4, 5, 6, 7, 8, 9, 10, 10, 11, 12, 13, 14, 15, 16,
                16, 17, 17, 19, 21,
              ][i] - 1
            ].id,
        },
      ),
    );
  bank.forEach(([title, answer, b, c, explanation], i) =>
    add("Question", title, [1, 1, 1, 2, 2, 17, 17, 6][i], {
      answer,
      choices: [b, answer, c].filter(Boolean).join("\n"),
      explanation,
      type: c ? "Single choice" : "True or false",
      difficulty: "Beginner",
    }),
  );
  for (const d of domains)
    add(
      "Interview",
      "How would you explain a key risk in " + d.title + " to a new colleague?",
      +d.number,
      {
        role: "General",
        answer:
          "Describe the asset, the impact, a relevant control and how you would verify it.",
      },
    );
  add("Interview", "Tell me about a time you corrected a mistake.", 22, {
    role: "Behavioural",
  });
  add(
    "Interview",
    "A colleague reports a suspicious email. What would you do first?",
    12,
    { role: "Scenario" },
  );
  for (const [title, d] of [
    ["Classify risks for a fictional company", 1],
    ["Draw a segmented home network", 2],
    ["Review sample file permissions", 3],
    ["Document a mock incident timeline", 12],
  ] as const)
    add("Lab", title, d, {
      platform: "Personal sandbox",
      minutes: "30",
      difficulty: "Beginner",
    });
  rows.push(...schedule(plan, rows).tasks);
  return { rows, revision: 1 };
}

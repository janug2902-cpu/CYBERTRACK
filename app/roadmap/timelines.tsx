import { useState } from "react";
import { ArrowDown, ArrowUp, Check, CalendarDays, Pencil } from "lucide-react";
import { make, shift, sum, done, days, fmt, duration } from "@/lib/model";
import { useStore } from "../store";
import { Section, Chips, Courses, Stats, useAtlas, Meter } from "./shared";
import { defaults, canonical, unique } from "./model";
import data from "./catalogue.json";

const steps = [
  [
    "Cybersecurity Fundamentals",
    "1.1",
    "Start with risk and the purpose of controls.",
    "None",
    "Classify risks for a fictional company.",
    "TryHackMe",
  ],
  [
    "Networking",
    "1.2",
    "Follow a request through the network stack.",
    "Basic terminology",
    "Draw a segmented home network.",
    "Cisco Skills for All",
  ],
  [
    "Linux & Windows",
    "1.3",
    "Compare users, services and access models.",
    "Basic networking",
    "Review permissions on sample files.",
    "Microsoft Learn",
  ],
  [
    "Programming & Cryptography",
    "1.4 1.5",
    "Learn automation alongside data protection.",
    "Terminal familiarity",
    "Parse a sample log and document how to protect it.",
    "freeCodeCamp",
  ],
  [
    "Security Tools & Methodologies",
    "2.1 2.3",
    "Study authorization and assessment quality.",
    "Networking and OS basics",
    "Draft scope and reporting rules for a lab.",
    "OWASP",
  ],
  [
    "Red Team + Blue Team Foundations",
    "2.1 3.1 3.2",
    "Compare assessment reports with monitoring data.",
    "Security controls",
    "Map a fictional finding to an alert.",
    "LetsDefend",
  ],
  [
    "Application & API Security",
    "5.1 5.2 2.6",
    "Connect design decisions to application risk.",
    "Programming and HTTP",
    "Review an example API authorization policy.",
    "PortSwigger Web Security Academy",
  ],
  [
    "Cloud Security & DevSecOps",
    "6",
    "Connect identity, infrastructure and delivery.",
    "Programming and networking",
    "Design a least-privilege release workflow.",
    "AWS Skill Builder",
  ],
  [
    "Threat Hunting & Incident Response",
    "3.7 3.8",
    "Turn telemetry into an incident timeline.",
    "SOC and SIEM basics",
    "Classify events in a mock incident.",
    "CyberDefenders",
  ],
  [
    "Purple Team & Security Validation",
    "4",
    "Use collaborative reviews to close detection gaps.",
    "Assessment and monitoring fundamentals",
    "Create a coverage matrix for sample controls.",
    "MITRE ATT&CK",
  ],
  [
    "Forensics, GRC & Advanced Domains",
    "7 8 9",
    "Relate investigations to risk and emerging technologies.",
    "Incident handling",
    "Write an evidence log and map risks to policy.",
    "NIST",
  ],
  [
    "Professional Specialization",
    "",
    "Build depth in your chosen areas.",
    "Foundations and one domain",
    "Present a reviewed capstone and document tradeoffs.",
    "Microsoft Learn",
  ],
];
const daysMap = [
  "1.1|CIA triad|Threats|Risk",
  "1.2|TCP/IP model|DNS|Ports|OSI model",
  "1.3|Linux file system|NTFS permissions|Linux hardening",
  "1.5 5.4|TLS handshake|PKI|Authentication",
  "1.4|Variables|Bash|PowerShell|Security automation",
  "2.2 1.2|Passive reconnaissance|Enumeration|Nmap|Wireshark",
  "2.5|OWASP Top 10|Burp Suite",
  "2.5|SQL injection|Cross-site scripting|CSRF",
  "2.5|IDOR|Authentication|JWT security|Broken access control",
  "2.6 2.5|API authorization|SSRF|Business logic vulnerabilities",
  "2.4 2.8|SMB security|Domain controllers|Kerberos",
  "2.7 9.1 9.2|Android architecture|Wi-Fi architecture|IoT architecture",
  "3.1 3.2 3.5|SOC architecture|Log collection|IDS|IPS",
  "3.3 3.2|Windows event logs|Splunk|Wazuh",
  "3.6 4.3|Threat actors|MITRE ATT&CK",
  "3.7 4.2|Hypothesis-driven hunting|Sigma rules",
  "3.8|Containment|Eradication|Recovery",
  "7.1|Digital evidence|Chain of custody|Evidence hashing",
  "7.4 7.7|Malware indicators|Isolated analysis environments|Assembly language",
  "6.2 6.3 6.4|AWS IAM|Microsoft Entra ID|Google Cloud IAM",
  "5.4|RBAC|ABAC|Zero Trust",
  "6.8 6.9|Secure Dockerfiles|Kubernetes RBAC|Network policies",
  "6.6 6.7|CI/CD security|SAST|DAST|SCA",
  "5.2 5.3 5.5|Input validation|Tenant isolation|STRIDE",
  "5.6 9.4|Threat modelling|AI threat modelling|Training data privacy",
  "4.1 4.4|Detection validation|Security control effectiveness",
  "8.2 8.3|ISO 27001|NIST CSF|Risk assessment",
  "5.6 4.5|Integrated security engineering project",
  "2.10|VAPT report writing|GitHub portfolio|Cybersecurity resume",
  "1.1|Technical interview questions|Scenario-based interviews|Cybersecurity job applications",
];
const monthIds = ["1 2.1 3.1", "2 5", "3 4.2", "6 5.4", "7", "4 5.5 8 9", ""];
const phases = [
  "Core Foundations",
  "Red Team",
  "Blue Team",
  "Security Engineering",
  "Purple Team and Career Preparation",
];
const starts = [0, 5, 12, 19, 25, 30];
export function Timelines() {
  const { model, pref, update, tone } = useAtlas(),
    { rows, day, p, t, plan, open, ask, save, notify, go } = useStore();
  const imported = rows.find(
    (r) => r.kind === "Plan" && r.roadmapPlan === "30",
  );
  const [start, setStart] = useState(imported?.start || plan?.start || p.start),
    [edit, editing] = useState(false);
  const deep = pref.custom ? pref.specialties : defaults.specialties;
  const pool = new Map(t.all.map((x) => [canonical(x.title), x]));
  const schedule = data.days.map((title, i) => {
    const [keys, ...names] = daysMap[i].split("|"),
      ids = keys.split(" ");
    const list = unique(
      names.flatMap((name) => {
        const r =
          model.linked.get(canonical(name)) || pool.get(canonical(name));
        return r ? t.leaves.get(r.id) || [] : [];
      }),
    );
    const items = list.length ? list : model.by(ids).slice(0, 3);
    const date = shift(imported?.start || start || day, i);
    const tasks = rows.filter(
      (r) =>
        r.kind === "Task" &&
        imported &&
        r.plan === imported.id &&
        +r.roadmapDay === i + 1,
    );
    const actual = sum(
      rows.filter(
        (r) =>
          r.kind === "Session" &&
          r.status !== "Active" &&
          !r.type?.toLowerCase().includes("break") &&
          (tasks.some((x) => x.id === r.link) ||
            (r.date === date && items.some((x) => x.id === r.link))),
      ),
    );
    return {
      title,
      items,
      date,
      actual,
      tasks,
      ids,
      finished: tasks.length
        ? tasks.every(done)
        : !!items.length && items.every(done),
    };
  });
  async function addPlan() {
    if (!start || imported) return;
    if (
      !(await ask({
        title: "Import the 30-day roadmap?",
        description:
          "Create a separate plan starting " +
          fmt(start) +
          " with " +
          schedule.reduce((s, d) => s + d.items.length, 0) +
          " linked tasks and make it active. Your existing plans and tasks will be preserved.",
        action: "Create plan",
      }))
    )
      return;
    const next = make("Plan", "Accelerated cybersecurity · 30 days", {
      start,
      end: shift(start, 29),
      hours: p.hours,
      status: "Active",
      scope: "All",
      roadmapPlan: "30",
    });
    const tasks = schedule.flatMap(({ items, date }, i) =>
      items.map((r) =>
        make("Task", r.title, {
          due: date,
          plan: next.id,
          minutes: r.minutes || "30",
          link: r.id,
          priority: r.priority,
          type: i === 27 ? "Practice" : "Theory",
          status: done(r) ? "Completed" : "Planned",
          roadmapDay: String(i + 1),
        }),
      ),
    );
    if (await save([next, ...tasks, { ...p, activePlan: next.id }]))
      notify("Roadmap imported into Study Planner");
  }
  function move(i: number, d: number) {
    const stages = [...pref.stages];
    stages.splice(i + d, 0, ...stages.splice(i, 1));
    void update({ stages });
  }
  function milestone(key: string, name: string) {
    return edit ? (
      <input
        aria-label={"Milestone " + key}
        defaultValue={pref.milestones[key] || name}
        onBlur={(e) => {
          const v = e.target.value.trim();
          if (v && v !== (pref.milestones[key] || name))
            update({ milestones: { ...pref.milestones, [key]: v } });
        }}
      />
    ) : (
      <strong>{pref.milestones[key] || name}</strong>
    );
  }
  return (
    <>
      <Section
        n={6}
        caption="Follow the arrows or study related stages in parallel. Prerequisites are suggestions. Estimates use your topic durations."
        action={
          <button onClick={() => editing(!edit)}>
            <Pencil />
            {edit ? "Finish editing" : "Edit sequence"}
          </button>
        }
      >
        <div className="ra-route">
          {pref.stages.map((index, i) => {
            const [name, keys, desc, pre, goal, res] = steps[index],
              ids = keys ? keys.split(" ") : deep,
              items = model.by(ids);
            const resource = rows.find(
              (x) => x.kind === "Resource" && x.title === res,
            );
            return (
              <div key={index} style={tone(ids[0][0])} className="ra-step">
                <span className="ra-badge">{i + 1}</span>
                <div className="ra-panel">
                  <div className="ra-heading">
                    {milestone("stage" + index, name)}
                    <Meter items={items} compact />
                    {edit && (
                      <>
                        <button
                          aria-label="Move stage up"
                          disabled={!i}
                          onClick={() => move(i, -1)}
                        >
                          <ArrowUp />
                        </button>
                        <button
                          aria-label="Move stage down"
                          disabled={i === 11}
                          onClick={() => move(i, 1)}
                        >
                          <ArrowDown />
                        </button>
                      </>
                    )}
                  </div>
                  <p>{desc}</p>
                  <small>
                    {index < 7 ? "P1" : index === 10 ? "P3" : "P2"} ·{" "}
                    {duration(sum(items))} estimated · Suggested background ·{" "}
                    {pre}
                  </small>
                  <details>
                    <summary>Practice and resources</summary>
                    <p>{goal}</p>
                    <Chips ids={ids} />
                    <button onClick={() => (resource ? open(resource) : go(6))}>
                      {resource?.title || "Learning Resources"} ↗
                    </button>
                  </details>
                </div>
                {i < 11 && <ArrowDown size={18} />}
              </div>
            );
          })}
        </div>
      </Section>
      <Section
        n={7}
        caption="A fast introduction to the foundations. Build professional proficiency through continued practice and review. Actual time includes sessions linked to a scheduled topic that day or its planner task."
      >
        <div className="ra-row">
          <label>
            Start date
            <input
              type="date"
              value={start}
              disabled={!!imported}
              onChange={(e) => setStart(e.target.value)}
            />
          </label>
          {imported ? (
            <button onClick={() => open(imported)}>View imported plan</button>
          ) : (
            <button className="primary" disabled={!start} onClick={addPlan}>
              <CalendarDays /> Import to planner
            </button>
          )}
          <button onClick={() => go(5)}>Study Planner ↗</button>
        </div>
        <div className="ra-phases">
          {phases.map((phase, j) => (
            <div key={j} style={tone(["1", "2", "3", "6", "4"][j])}>
              <h3>{phase}</h3>
              {schedule
                .slice(starts[j], starts[j + 1])
                .map(
                  ({ title, date, items, finished, actual, tasks, ids }, k) => (
                    <details
                      key={date}
                      className={
                        "ra-day " +
                        (finished ? "is-done" : date < day ? "is-late" : "")
                      }
                      aria-current={date === day ? "date" : undefined}
                    >
                      <summary>
                        <b>Day {starts[j] + k + 1}</b>
                        <span>{title}</span>
                        <small>
                          {date === day ? "Today" : fmt(date)}{" "}
                          {finished ? (
                            <Check size={15} />
                          ) : days(date, day) > 0 ? (
                            " · Overdue"
                          ) : (
                            ""
                          )}
                        </small>
                      </summary>
                      <Stats items={items} />
                      <small>
                        {duration(sum(items))} estimated · {duration(actual)}{" "}
                        logged
                      </small>
                      <Chips ids={ids} />
                      <Courses items={items} />
                      {tasks.map((x) => (
                        <button key={x.id} onClick={() => open(x)}>
                          Task · {x.title} · {x.status}
                        </button>
                      ))}
                    </details>
                  ),
                )}
            </div>
          ))}
        </div>
      </Section>
      <Section
        n={8}
        action={
          <button onClick={() => editing(!edit)}>
            <Pencil />
            {edit ? "Finish editing" : "Edit milestones"}
          </button>
        }
        caption="Estimated milestones. Adjust your goals as your study time and practical experience change."
      >
        <div className="ra-route">
          {data.months.map(({ name, items }, i) => {
            const ids = monthIds[i] ? monthIds[i].split(" ") : deep;
            const [time, title] = name.split(" — ");
            return (
              <div key={name} className="ra-step" style={tone(ids[0][0])}>
                <span className="ra-badge">{i + 1}</span>
                <div className="ra-panel">
                  <small>{time}</small>
                  {milestone("month" + i, title)}
                  <p>{items.join(" · ")}</p>
                  <Meter items={model.by(ids)} />
                  <Chips ids={ids} />
                </div>
              </div>
            );
          })}
        </div>
      </Section>
    </>
  );
}

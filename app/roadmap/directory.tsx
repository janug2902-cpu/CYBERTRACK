import { useState } from "react";
import { ArrowUpRight, Bookmark, BookOpen, Box, Star } from "lucide-react";
import { useStore } from "../store";
import { done, make, type Row } from "@/lib/model";
import { Section, useAtlas, Stats, Chips, Glyph } from "./shared";
import { clean, canonical, skill } from "./model";
import data from "./catalogue.json";
import tools from "./tools.json";
import links from "@/data/links.json";
import { roleDescriptions } from "./roles";

const roleDomains = [
  "2.1 2.3 2.1 2.5 2.6 2.7 2.9 2.4",
  "3.1 3.2 3.3 3.6 3.7 3.8 4.2 3.4",
  "4.1 4.4 4.2 4.3 4.5",
  "5.1 5.2 5.6 5.2 5.1 5.5",
  "6.1 6.5 6.6 6.8 6.9 6.2",
  "7.1 7.2 7.4 7.7 7.3",
  "8.1 8.3 8.4 8.2 8.4 8.5 8.6",
  "9.4 9.5 9.2 9.3 9.6 9.7 1.5",
];
const roleInfo = [
  [
    "Review authorized assessments and explain findings to system owners.",
    "Complete web application VAPT assessment",
    "eJPT",
    "2.10",
  ],
  [
    "Triage evidence and improve detection and response workflows.",
    "SOC incident investigation",
    "BTL1",
    "3.8",
  ],
  [
    "Connect control reviews to measurable detection coverage.",
    "Threat detection engineering project",
    "SC-200",
    "4.2",
  ],
  [
    "Prevent product defects from design through release.",
    "Secure application architecture review",
    "CompTIA Security+",
    "5.5",
  ],
  [
    "Secure cloud identities, workloads and delivery pipelines.",
    "Cloud security assessment",
    "CCSP",
    "6.6",
  ],
  [
    "Preserve evidence and explain incident findings.",
    "Digital forensics investigation",
    "CompTIA Security+",
    "7.1",
  ],
  [
    "Assess controls, document risk and communicate priorities.",
    "Secure application architecture review",
    "CISM",
    "8.2",
  ],
  [
    "Evaluate emerging technologies and document mitigations.",
    "Existing software application security assessment",
    "CISSP",
    "9.7",
  ],
];
export function Careers() {
  const { model, pref, update, tone } = useAtlas(),
    { rows, open } = useStore();
  return (
    <Section
      n={9}
      caption="Select a role to explore its learning path. Skill ratings and topic coverage measure different things. Credentials and portfolio ideas are suggestions."
    >
      <div className="ra-root">Cybersecurity Careers</div>
      <div className="ra-careers">
        {data.careers.map(({ name, items }, i) => (
          <details key={name} style={tone(String(i + 2))}>
            <summary>
              <Glyph cat={String(i + 2)} />
              {name}
              <small>{items.length} roles</small>
            </summary>
            {items.map((role, j) => {
              const [desc, project, cert, secondary] = roleInfo[i],
                id = roleDomains[i].split(" ")[j],
                b = model.lookup.get(id)!,
                required = b.items,
                missing = required.filter((r) => +r.level < 3 || !r.level),
                liked = pref.interests.includes(role);
              return (
                <details key={role} className="ra-role">
                  <summary>
                    {role}
                    {liked && <Star size={15} />}
                    <small>{skill(required).toFixed(1)}/5</small>
                  </summary>
                  <small>
                    {name} · {b.title}
                  </small>
                  <p>{roleDescriptions[role] || desc}</p>
                  <strong>Suggested path</strong>
                  <Chips ids={Array.from(new Set(["1.1", id, secondary]))} />
                  <p>
                    Skills ·{" "}
                    {required
                      .slice(0, 5)
                      .map((r) => r.title)
                      .join(", ") || "Add the related curriculum topics"}
                  </p>
                  <Stats items={required} />
                  <p>
                    Below level 3 ·{" "}
                    {missing.length
                      ? missing.map((r) => r.title).join(", ")
                      : required.length
                        ? "None"
                        : "Unrated"}
                  </p>
                  {b.children.some((x) => x.missing) && (
                    <p>
                      Not yet tracked ·{" "}
                      {b.children
                        .filter((x) => x.missing)
                        .map((x) => x.title)
                        .join(", ")}
                    </p>
                  )}
                  {[project, cert].map((title, n) => {
                    const item = rows.find(
                      (r) =>
                        r.title === title &&
                        r.kind === (n ? "Certification" : "Project"),
                    );
                    return item ? (
                      <button key={title} onClick={() => open(item)}>
                        {title} ↗
                      </button>
                    ) : (
                      <p key={title}>{title}</p>
                    );
                  })}
                  <button
                    aria-pressed={liked}
                    onClick={() =>
                      update({
                        interests: liked
                          ? pref.interests.filter((n) => n !== role)
                          : [...pref.interests, role],
                      })
                    }
                  >
                    <Star />
                    {liked ? "Interested" : "Save career interest"}
                  </button>
                </details>
              );
            })}
          </details>
        ))}
      </div>
    </Section>
  );
}
const resources: Record<string, string> = {
  HackerSploit: "https://www.youtube.com/channel/UC0ZTPkdxlAKf-V33tqXwi3Q",
  LiveOverflow: "https://liveoverflow.com/",
  "Atomic Red Team": tools["Atomic Red Team"].url,
  "MITRE CALDERA": tools["MITRE CALDERA"].url,
  "OWASP ASVS":
    "https://owasp.org/www-project-application-security-verification-standard/",
  "OWASP WSTG": "https://owasp.org/www-project-web-security-testing-guide/",
  "OWASP API Security": "https://owasp.org/www-project-api-security/",
  "OWASP MASVS and MASTG": "https://mas.owasp.org/",
  "Official Docker documentation": tools.Docker.url,
  "Official Kubernetes documentation": tools.Kubernetes.url,
  "OWASP DevSecOps resources": "https://owasp.org/projects/devsecops-guideline",
  "Malware Unicorn": "https://malwareunicorn.org/",
  "REMnux documentation": "https://docs.remnux.org/",
  "NIST Cybersecurity Framework": "https://www.nist.gov/cyberframework",
  "ISO official resources": "https://www.iso.org/standard/27001",
  "CIS Controls": "https://www.cisecurity.org/controls",
  "CERT-In official resources": "https://www.cert-in.org.in/",
  "OWASP GenAI Security": "https://genai.owasp.org/",
  "OWASP IoT": "https://owasp.org/www-project-internet-of-things/",
};
const names =
  "TryHackMe|Hack The Box Academy|PortSwigger Web Security Academy|LetsDefend|CyberDefenders|OverTheWire|pwn.college|CryptoHack|Cisco Skills for All|OWASP|MITRE ATT&CK|MITRE ATLAS|APIsec University|Microsoft Learn|AWS Skill Builder|Google Cloud training|NIST|Professor Messer|NetworkChuck|David Bombal|The Cyber Mentor|John Hammond|LiveOverflow|IppSec|HackerSploit|Simply Cyber|freeCodeCamp".split(
    "|",
  );
export function official(name: string) {
  return resources[name] || links[names.indexOf(name)];
}
function typeOf(name: string, video: boolean) {
  if (name === "Professor Messer") return "Certification preparation";
  if (video) return "Video tutorial";
  if (/OverTheWire|CryptoHack|pwn.college/.test(name)) return "CTF platform";
  if (/CyberDefenders|LetsDefend|TryHackMe|PortSwigger/.test(name))
    return "Practical lab";
  if (
    /Learn|Academy|training|Skills|University|Skill Builder|freeCodeCamp/.test(
      name,
    )
  )
    return "Structured course";
  if (name === "Malware Unicorn") return "Written tutorial";
  if (/documentation|ASVS|WSTG|MASVS|DevSecOps|CALDERA|Atomic/.test(name))
    return "Documentation";
  return "Reference material";
}
export function Library({ tool = false }: { tool?: boolean }) {
  const { model, tone, inspect } = useAtlas(),
    { all, open, go, t, save, notify, patch } = useStore();
  const groups = tool ? data.tools : data.resources;
  const [group, pick] = useState(0),
    [q, type] = useState("");
  const list = groups.flatMap((g, i) =>
    !q && i !== group
      ? []
      : g.items
          .filter((x) => clean(x).includes(clean(q)))
          .map((name) => ({ name, i })),
  );
  const [busy, spin] = useState(false);
  async function track(r: Row) {
    if (busy) return;
    spin(true);
    try {
      if (await save([r])) {
        notify("Added to " + (tool ? "Skills Matrix" : "Learning Resources"));
        open(r);
      }
    } finally {
      spin(false);
    }
  }
  return (
    <Section
      n={tool ? 10 : 11}
      action={
        <button onClick={() => go(tool ? 16 : 6)}>
          {tool ? "Skills Matrix" : "Resource library"} ↗
        </button>
      }
      caption={
        tool
          ? "Study each tool’s purpose and defensive context. Practical work belongs in authorized labs. Skill ratings come from your Skills Matrix."
          : "Open the original source or save it to your learning library. Access conditions depend on the provider."
      }
    >
      <input
        type="search"
        placeholder={tool ? "Search tools" : "Search resources"}
        value={q}
        onChange={(e) => type(e.target.value)}
      />
      <div className="ra-row">
        {groups.map((g, i) => (
          <button
            key={g.name}
            aria-pressed={!q && group === i}
            onClick={() => {
              pick(i);
              type("");
            }}
          >
            {g.name}
          </button>
        ))}
      </div>
      <div className="ra-grid">
        {list.map(({ name, i }) => {
          const meta = tool ? tools[name as keyof typeof tools] : undefined;
          const id =
            meta?.domain ||
            [
              "1.1",
              "2.1",
              "3.1",
              "4.1",
              "5.1",
              "6.1",
              "7.1",
              "8.1",
              "9.4",
              "1.1",
            ][i];
          const d = model.lookup.get(id)!,
            url = meta?.url || official(name);
          const item = all.find(
            (r) =>
              r.kind === (tool ? "Skill" : "Resource") &&
              (clean(r.title) === clean(name) ||
                r.roadmapEntry === name ||
                (!tool &&
                  r.url?.replace(/\/$/, "") === url?.replace(/\/$/, ""))),
          );
          const hidden = item && (item.archived || item.deleted);
          const topic = model.linked.get(canonical(name));
          const link =
            topic && t.index.has(topic.id)
              ? topic
              : t.domains.find((r) => +r.number === d.source);
          const type = typeOf(name, i === 9);
          return (
            <div key={i + name} className="ra-card" style={tone(d.cat)}>
              <small>
                {meta ? <Box size={15} /> : <BookOpen size={15} />}
                {groups[i].name}
              </small>
              <a href={url} target="_blank" rel="noreferrer">
                {name} <ArrowUpRight size={16} />
              </a>
              <p>{meta ? meta.purpose + " · " + meta.difficulty : type}</p>
              <button
                className="plain"
                onClick={() =>
                  link && link.kind !== "Domain" ? open(link) : inspect(d)
                }
              >
                {topic?.title || d.title} ↗
              </button>
              {meta && (
                <small>
                  {item?.status || "Untracked"} · {item?.level || 0}/5
                  proficiency
                </small>
              )}
              {item?.notes && <p>{item.notes.slice(0, 115)}</p>}
              {meta && item && !hidden && (
                <label>
                  Learning status
                  <select
                    value={item.status}
                    onChange={(e) => patch(item, { status: e.target.value })}
                  >
                    {Array.from(
                      new Set([
                        "Not started",
                        "In progress",
                        "Completed",
                        "On hold",
                        item.status,
                      ]),
                    ).map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </label>
              )}
              <button
                disabled={busy}
                onClick={() =>
                  hidden
                    ? go(22)
                    : item
                      ? open(item)
                      : track(
                          make(tool ? "Skill" : "Resource", name, {
                            roadmapEntry: name,
                            link: link?.id || "",
                            ...(tool
                              ? {
                                  level: "0",
                                  target: "3",
                                  difficulty: meta?.difficulty || "Beginner",
                                }
                              : {
                                  url,
                                  type:
                                    (
                                      {
                                        "Video tutorial": "Video",
                                        "Structured course": "Course",
                                        "CTF platform": "CTF challenge",
                                        "Written tutorial": "Article",
                                        "Certification preparation":
                                          "Certification material",
                                        "Reference material": "Other",
                                      } as Record<string, string>
                                    )[type] || type,
                                  platform: name,
                                }),
                          }),
                        )
                }
              >
                <Bookmark />
                {hidden
                  ? "View archived or deleted"
                  : item
                    ? tool
                      ? "Edit skill & notes"
                      : done(item)
                        ? "Completed"
                        : "Open · " + item.status
                    : tool
                      ? "Track skill"
                      : "Save to library"}
              </button>
            </div>
          );
        })}
      </div>
      {!list.length && <p>No matches.</p>}
    </Section>
  );
}

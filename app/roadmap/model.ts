import { tree, type Row, isNode, done, make } from "@/lib/model";
import data from "./catalogue.json";
import { z } from "zod";

export const classes = [
  ["Core Foundations", "Foundations", "#10151E", "#34485D", "#7894B5"],
  [
    "Red Team — Offensive Security",
    "Red Team",
    "#201214",
    "#633237",
    "#EF6666",
  ],
  [
    "Blue Team — Defensive Security",
    "Blue Team",
    "#101B29",
    "#294D73",
    "#60A5FA",
  ],
  [
    "Purple Team — Security Validation",
    "Purple Team",
    "#1B1526",
    "#503D6B",
    "#A78BFA",
  ],
  [
    "Application & Product Security",
    "App Security",
    "#0D201A",
    "#285849",
    "#34D399",
  ],
  ["Cloud Security & DevSecOps", "Cloud", "#0D201F", "#285953", "#2DD4BF"],
  ["Digital Forensics & Malware", "Forensics", "#211912", "#604831", "#D6A477"],
  ["Governance, Risk & Compliance", "GRC", "#171B21", "#3D4653", "#94A3B8"],
  ["Advanced Security Domains", "Advanced", "#171A1E", "#414852", "#CBD5E1"],
];
export const specs = data.domains as [string, string, number, string[][]][];
const strings = z.record(z.string(), z.string());
const settings = z.object({
  names: strings,
  descriptions: strings,
  colors: strings,
  icons: strings,
  assigned: strings,
  bindings: strings,
  order: z.array(z.string()),
  specialties: z.array(z.string()),
  breadth: z.array(z.string()),
  interests: z.array(z.string()),
  stages: z.array(z.number().int().min(0).max(11)),
  milestones: strings,
  target: z.number().min(1).max(5),
  custom: z.boolean(),
});
export type Settings = z.infer<typeof settings>;
export const defaults: Settings = {
  names: {},
  descriptions: {},
  colors: {},
  icons: {},
  assigned: {},
  bindings: {},
  order: [],
  specialties: ["5.1", "2", "6.6"],
  breadth: ["2", "3", "6", "8", "7"],
  interests: [],
  stages: Array.from({ length: 12 }, (_, i) => i),
  milestones: {},
  target: 4,
  custom: true,
};
export function preferences(p: Row) {
  try {
    return settings.parse({ ...defaults, ...JSON.parse(p.roadmap || "{}") });
  } catch {
    return defaults;
  }
}
export const unique = (rs: Row[]) =>
  Array.from(new Map(rs.map((r) => [r.id, r])).values());
export const clean = (s: string) => s.toLowerCase().replace(/[^a-z0-9+]/g, "");
const aliases: Record<string, string> = {
  threat: "Threats",
  vulnerability: "Vulnerabilities",
  exploit: "Exploits",
  attackvector: "Attack vectors",
  iocs: "IOC",
  ioas: "IOA",
  ttps: "TTP",
  filesystem: "Linux file system",
  permissions: "File permissions",
  ownership: "File ownership",
  systemhardening: "Linux hardening",
  registry: "Windows Registry",
  json: "JSON processing",
  csv: "CSV processing",
  socketprogramming: "Socket programming fundamentals",
  reportgeneration: "Security report generation",
  bashscripting: "Bash",
  networkenumeration: "Enumeration",
  burpsuite: "Burp Suite Proxy",
  sessionmanagementvulnerabilities: "Session management flaws",
  restapitesting: "REST",
  graphqlsecuritytesting: "GraphQL security",
  apigatewaysecurity: "API gateways",
  staticapplicationanalysis: "Static APK analysis",
  professionalpenetrationtestingreports: "VAPT report writing",
  technicalfindings: "Technical vulnerability reports",
  vulnerabilityreporting: "Reporting",
  securitydashboards: "SIEM dashboards",
  intelligenceenrichment: "Indicator enrichment",
  behaviouralbaselines: "Baseline behaviour",
  huntingqueries: "Threat hunting queries",
  incidenttimelines: "Incident timeline creation",
  soar: "SOAR fundamentals",
  redteamandblueteamcollaboration: "Red and Blue Team collaboration",
  securitycontroleffectiveness: "Control effectiveness",
  securityarchitecturereviews: "Secure architecture reviews",
  awskms: "KMS",
  containerregistrysecurity: "Container registries",
  forensicreporting: "Forensic report writing",
  assemblylanguage: "Assembly fundamentals",
  nistcybersecurityframework: "NIST CSF",
  gdprfundamentals: "GDPR",
  businesscontinuityplanning: "Business continuity",
  disasterrecoveryplanning: "Disaster recovery",
  recoverypointobjective: "RPO",
  recoverytimeobjective: "RTO",
  "80211fundamentals": "802.11",
  forwardproxies: "Proxies",
  techniquemapping: "MITRE ATT&CK mapping",
  securityregressiontesting: "Security regression tests",
  osimodel: "OSI model and all seven layers",
};
export function canonical(title: string) {
  const key = clean(title);
  return clean(
    Object.hasOwn(aliases, key)
      ? aliases[key]
      : /^(physical|data link|network|transport|session|presentation|application) layer$/i.test(
            title,
          )
        ? "OSI " + title
        : title,
  );
}
export type Branch = {
  id: string;
  title: string;
  cat: string;
  source: number;
  children: Branch[];
  items: Row[];
  row?: Row;
  key?: string;
  missing?: boolean;
  excluded?: boolean;
  desc?: string;
};
export function buildModel(
  t: ReturnType<typeof tree>,
  all: Row[],
  pref: Settings,
) {
  const index = new Map(all.filter(isNode).map((r) => [r.id, r]));
  const matches = new Map<string, Row[]>();
  for (const r of index.values()) {
    if (!["Subtopic", "Topic"].includes(r.kind)) continue;
    for (const k of [canonical(r.title), r.roadmapKey].filter(Boolean)) {
      const a = matches.get(k) || [];
      a.push(r);
      matches.set(k, a);
    }
  }
  const rootDomain = (r: Row) =>
    t.path.get(r.id)?.find((a) => a.kind === "Domain");
  const used = new Set<string>(),
    lookup = new Map<string, Branch>(),
    linked = new Map<string, Row>(),
    missing = new Map<string, Branch>();
  const rowsFor = (r: Row) => t.leaves.get(r.id) || [];
  function branch(
    id: string,
    title: string,
    cat: string,
    source: number,
    children: Branch[] = [],
    row?: Row,
  ): Branch {
    const b = {
      id,
      title,
      cat,
      source,
      children,
      items: unique([
        ...(row ? rowsFor(row) : []),
        ...children.flatMap((x) => x.items),
      ]),
      row,
    };
    lookup.set(id, b);
    return b;
  }
  function leaf(
    title: string,
    id: string,
    cat: string,
    source: number,
    group: string,
    optional = false,
  ): Branch {
    const key = canonical(
      group === "Windows fundamentals" && title === "Services"
        ? "Windows services"
        : title,
    );
    const options = matches.get(key) || [];
    const original =
      index.get(pref.bindings[key]) ||
      linked.get(key) ||
      options.find((x) => x.roadmapKey === key) ||
      options.find(
        (x) =>
          Number(rootDomain(x)?.number) === source &&
          index.get(x.parent)?.title === group,
      ) ||
      options.find((x) => Number(rootDomain(x)?.number) === source) ||
      options.find((x) => t.index.has(x.id)) ||
      options[0];
    if (original) linked.set(key, original);
    const row = original && t.index.get(original.id);
    function nested(r: Row): Branch {
      const children = (t.children.get(r.id) || []).map(nested);
      const child = branch(id + "-" + r.id, r.title, cat, source, children, r);
      child.excluded = !child.items.length;
      return child;
    }
    const b = branch(
      id,
      title,
      cat,
      source,
      row && !optional ? (t.children.get(row.id) || []).map(nested) : [],
      row,
    );
    // Curated headings can span several source groups. Count only the
    // explicitly mapped descendants, plus a heading if it is a tracked leaf.
    if (optional && row && t.children.has(row.id)) b.items = [];
    b.key = key;
    b.excluded = !optional && !!original && !b.items.length;
    b.missing = !optional && !original;
    if (b.missing && !missing.has(key)) missing.set(key, b);
    b.items.forEach((r) => used.add(r.id));
    return b;
  }
  const domains = specs.map(([id, title, source, topics]) => {
    const cat = id.split(".")[0];
    const children = topics.map(([name, ...items], i) => {
      const uid = id + "-" + i;
      if (!items.length) return leaf(name, uid, cat, source, title);
      const b = leaf(name, uid, cat, source, title, true);
      b.children = items.map((label, j) =>
        leaf(label, uid + "-" + j, cat, source, name),
      );
      b.items = unique([...b.items, ...b.children.flatMap((x) => x.items)]);
      return b;
    });
    return branch(id, title, cat, source, children);
  });
  const custom = t.ordered.filter(
    (r) => r.kind === "Category" && r.roadmapCustom,
  );
  const extra = new Map<string, Row[]>();
  // Keep original foundation topics under their home domain even when a
  // second discipline also references them. Progress is deduplicated by ID.
  for (const r of t.all) {
    const domain = rootDomain(r);
    const home = domain?.number && lookup.get("1." + domain.number);
    if (home ? !home.items.includes(r) : !used.has(r.id)) {
      const category = t.path.get(r.id)?.find((a) => a.roadmapCustom);
      const k = domain?.id || category?.id || "other";
      const list = extra.get(k) || [];
      list.push(r);
      extra.set(k, list);
    }
  }
  for (const [key, list] of extra) {
    const d = t.index.get(key),
      source = Number(d?.number) || 0;
    const cat =
      t.path.get(list[0].id)?.find((a) => a.roadmapCustom)?.id ||
      domains.find((x) => x.source === source)?.cat ||
      "1";
    const id = "extra-" + key;
    const nested = (rs: Row[], ancestor: string): Branch[] => {
      const group = new Map<string, Row>();
      for (const r of rs) {
        const path = t.path.get(r.id) || [],
          pos = path.findIndex((x) => x.id === ancestor);
        const n = (pos >= 0 ? path[pos + 1] : undefined) || r;
        group.set(n.id, n);
      }
      return Array.from(group.values(), (r) => {
        const children = rs.filter((x) =>
          t.path.get(x.id)?.some((a) => a.id === r.id),
        );
        const b = branch(
          id + r.id,
          r.title,
          cat,
          source,
          children.length ? nested(children, r.id) : [],
          r,
        );
        if (children.length) b.items = children;
        return b;
      });
    };
    const b = branch(
      id,
      (source ? "More · " : "") + (d?.title || "Other curriculum topics"),
      cat,
      source,
      nested(list, key),
    );
    b.row = d;
    const base =
      source <= 5 ? domains.find((x) => x.source === source) : undefined;
    if (base) {
      b.title = "Additional curriculum";
      base.children.push(b);
      base.items = unique([...base.items, ...b.items]);
    } else domains.push(b);
  }
  for (const d of t.domains)
    if (!d.number && !extra.has(d.id)) {
      const cat = t.path.get(d.id)?.find((a) => a.roadmapCustom)?.id || "1";
      const b = branch("extra-" + d.id, d.title, cat, 0, [], d);
      domains.push(b);
    }
  const cats = [
    ...classes.map((x, i) => ({
      id: String(i + 1),
      title: x[0],
      desc: data.purposes[i],
    })),
    ...custom.map((r) => ({ id: r.id, title: r.title, desc: r.description })),
  ];
  const categories = cats.map(({ id, title, desc }) => {
    const children = domains.filter((d) => {
      const dest = pref.assigned[d.id];
      return (cats.some((c) => c.id === dest) ? dest : d.cat) === id;
    });
    function assign(b: Branch) {
      b.cat = id;
      b.children.forEach(assign);
    }
    children.forEach(assign);
    const b = branch(id, pref.names[id] || title, id, 0, children);
    b.desc = pref.descriptions[id] || desc;
    b.row = t.index.get(id);
    return b;
  });
  const order = (id: string) =>
    pref.order.indexOf(id) < 0 ? 999 : pref.order.indexOf(id);
  categories.sort((a, b) => order(a.id) - order(b.id));
  const by = (ids: string[]) =>
    unique(ids.flatMap((id) => lookup.get(id)?.items || []));
  return { categories, domains, lookup, by, missing, linked };
}
export type Atlas = ReturnType<typeof buildModel>;
export function additions(
  model: Atlas,
  t: ReturnType<typeof tree>,
  entries: Branch[],
) {
  const newRows: Row[] = [],
    seen = new Set<string>(),
    groups = new Map<number, Row>();
  for (const entry of entries) {
    if (!entry.key || seen.has(entry.key) || !model.missing.has(entry.key))
      continue;
    const d = t.domains.find((r) => +r.number === entry.source);
    if (!d) continue;
    const group =
      groups.get(entry.source) ||
      t.children.get(d.id)?.find((r) => r.roadmapGroup === "1") ||
      make("Topic", "Roadmap extensions", { parent: d.id, roadmapGroup: "1" });
    if (!groups.has(entry.source) && !t.index.has(group.id))
      newRows.push(group);
    groups.set(entry.source, group);
    const advanced = ["2", "4", "7", "9"].includes(entry.cat);
    newRows.push(
      make("Subtopic", entry.title, {
        parent: group.id,
        roadmapKey: entry.key,
        priority: advanced ? "P3" : "P2",
        difficulty: advanced ? "Advanced" : "Intermediate",
        objective:
          "Explain " +
          entry.title +
          " and its defensive significance. Use only authorized practice environments.",
      }),
    );
    seen.add(entry.key);
  }
  return newRows;
}
export const theory = (r: Row) => !!r.check0;
export const practice = (r: Row) => !!(r.check3 || r.check4);
export const skill = (list: Row[]) =>
  list.reduce((a, r) => a + (Number(r.level) || 0), 0) / (list.length || 1);
export const count = (rs: Row[]) => rs.filter(done).length;

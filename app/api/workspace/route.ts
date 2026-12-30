import {
  existsSync,
  readFileSync,
  writeFileSync,
  mkdirSync,
  renameSync,
} from "node:fs";
import { z } from "zod";
import {
  admin,
  identity,
  originOK,
  fail,
  configured,
  browserOnly,
  local,
} from "@/lib/server";
import { schema, Snapshot, checkTree, Row } from "@/lib/model";
import { seed } from "@/lib/seed";
export const dynamic = "force-dynamic";
function localPath(req: Request) {
  const id = req.headers.get("x-test-run");
  return (
    process.cwd() +
    "/.local/" +
    (local && id && z.uuid().safeParse(id).success
      ? "test-" + id
      : "workspace") +
    ".json"
  );
}
function read(file: string): Snapshot {
  return existsSync(file)
    ? JSON.parse(readFileSync(file, "utf8"))
    : { rows: [], revision: 0 };
}
function write(file: string, state: Snapshot) {
  mkdirSync(process.cwd() + "/.local", { recursive: true });
  writeFileSync(file + ".tmp", JSON.stringify(state));
  renameSync(file + ".tmp", file);
}
async function commit(
  file: string,
  id: string,
  revision: number,
  changes: Row[],
  replace = false,
) {
  if (id === "local") {
    const old = read(file);
    if (old.revision !== revision)
      return fail("Workspace changed. Refresh before retrying.", 409);
    const map = new Map((replace ? [] : old.rows).map((r) => [r.id, r]));
    for (const r of changes) map.set(r.id, r);
    const rows = [...map.values()];
    try {
      checkTree(rows);
    } catch {
      return fail("Invalid parent or missing link");
    }
    if (
      rows.filter(
        (r) => r.kind === "Session" && r.status === "Active" && !r.deleted,
      ).length > 1 ||
      rows.filter((r) => r.kind === "Profile").length !== 1
    )
      return fail("Duplicate timer or profile");
    write(file, { rows, revision: revision + 1 });
  } else {
    const { error } = await admin().rpc("commit_workspace", {
      subject: id,
      expected: revision,
      changes,
      replace_all: replace,
    });
    if (error)
      return error.message.includes("revision_conflict")
        ? fail("Workspace changed. Refresh before retrying.", 409)
        : error.message.includes("rate_limit")
          ? fail("Please try again in a minute", 429)
          : fail(
              "Database rejected this change. Check relationships and migration.",
              422,
            );
  }
  return Response.json({ revision: revision + 1 });
}
export function GET(req: Request) {
  return loadWorkspace(req, false);
}
async function loadWorkspace(req: Request, createGuest: boolean) {
  if (browserOnly && createGuest) {
    const zone = new URL(req.url).searchParams.get("zone") || "UTC";
    try {
      new Intl.DateTimeFormat("en", { timeZone: zone });
    } catch {
      return fail("Invalid timezone");
    }
    return Response.json(
      { ...seed(zone), browser: true },
      {
        headers: { "Cache-Control": "private,no-store" },
      },
    );
  }
  if (!configured && !local)
    return fail("Cloud storage configuration is incomplete.", 503);
  const user = await identity(req, createGuest);
  if (!user)
    return local
      ? fail("Open CyberTrack on this computer.", 403)
      : fail(
          "Cloud workspace unavailable. Check guest sessions and browser cookies.",
          401,
        );
  let state: Snapshot;
  const known = Number(new URL(req.url).searchParams.get("revision"));
  if (user.db) {
    if (known > 0) {
      const { data } = await user.db
        .from("workspaces")
        .select("revision")
        .eq("owner", user.id)
        .maybeSingle();
      if (data?.revision === known) return new Response(null, { status: 204 });
    }
    const { data, error } = await user.db.rpc("read_workspace");
    if (error) return fail("Check database migrations and permissions", 500);
    state = data;
  } else state = read(localPath(req));
  if (known > 0 && known === state.revision)
    return new Response(null, { status: 204 });
  if (!state.revision) {
    const zone = new URL(req.url).searchParams.get("zone") || "UTC";
    try {
      new Intl.DateTimeFormat("en", { timeZone: zone });
    } catch {
      return fail("Invalid timezone");
    }
    state = seed(zone);
    const result = await commit(localPath(req), user.id, 0, state.rows);
    if (!result.ok) return result;
  }
  return Response.json(
    { ...state, local: !user.db },
    { headers: { "Cache-Control": "private,no-store" } },
  );
}
const payload = z
  .object({
    revision: z.number().int().positive(),
    changes: z.array(schema).min(1).max(10000),
    replace: z.boolean().optional(),
  })
  .strict();
export async function POST(req: Request) {
  if (
    !originOK(req) ||
    !req.headers.get("content-type")?.startsWith("application/json")
  )
    return fail("Invalid origin", 403);
  if (req.headers.get("x-open-workspace") === "1")
    return loadWorkspace(req, true);
  const user = await identity(req);
  if (!user)
    return fail(
      "Workspace disconnected. Export your data before reloading.",
      401,
    );
  const raw = await req.text();
  if (raw.length > 4200000) return fail("Import too large", 413);
  const input = payload.safeParse(
    await Promise.resolve()
      .then(() => JSON.parse(raw))
      .catch(() => null),
  );
  if (!input.success) return fail(input.error.issues[0].message);
  const { revision, changes, replace } = input.data;
  if (replace) {
    try {
      checkTree(changes);
      if (
        changes.filter((r) => r.kind === "Profile" && !r.archived && !r.deleted)
          .length !== 1
      )
        throw Error();
    } catch {
      return fail("Invalid workspace backup");
    }
  }
  return commit(localPath(req), user.id, revision, changes, replace);
}

import { admin, identity, originOK, fail } from "@/lib/server";
import { detect } from "@/lib/files";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
const dir = process.cwd() + "/.local/files/";
export async function POST(req: Request) {
  if (!originOK(req)) return fail("Invalid origin", 403);
  const u = await identity(req);
  if (!u) return fail("Workspace unavailable", 401);
  if (+(req.headers.get("content-length") || Infinity) > 3145728)
    return fail("Maximum file size is 3 MB");
  const b = new Uint8Array(await req.arrayBuffer()),
    type = detect(b);
  if (!type || type[1] !== req.headers.get("content-type"))
    return fail("Choose a PNG, JPEG, PDF or plain text file");
  const path = crypto.randomUUID() + "." + type[0];
  if (u.db) {
    const slot = await admin().rpc("take_upload_slot", { subject: u.id });
    if (!slot.data)
      return fail("Upload limit reached. Retry in one minute.", 429);
    const { error } = await admin()
      .storage.from("evidence")
      .upload(u.id + "/" + path, b, { contentType: type[1] });
    if (error) return fail("Private upload failed");
  } else {
    mkdirSync(dir, { recursive: true });
    writeFileSync(dir + path, b);
  }
  return Response.json({ path });
}
export async function GET(req: Request) {
  const u = await identity(req);
  if (!u) return fail("Workspace unavailable", 401);
  const path = new URL(req.url).searchParams.get("path") || "";
  if (!/^[a-f0-9-]{36}\.(pdf|png|jpg|txt)$/.test(path))
    return fail("Invalid path");
  if (!u.db)
    return existsSync(dir + path)
      ? new Response(readFileSync(dir + path), {
          headers: {
            "Content-Disposition": "attachment",
            "Content-Type": "application/octet-stream",
          },
        })
      : fail("Missing", 404);
  const { data, error } = await u.db.storage
    .from("evidence")
    .createSignedUrl(u.id + "/" + path, 60, { download: true });
  return error ? fail("Missing", 404) : Response.redirect(data.signedUrl);
}

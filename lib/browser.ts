import { checkTree, type Snapshot } from "./model";
import { detect } from "./files";

// A single transaction compares and updates the revision across tabs.
function access<T>(
  key: string,
  update: (current: T | undefined) => T,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("CyberTrack", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("data");
    request.onerror = () =>
      reject(Error("Allow site storage to open CyberTrack."));
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction("data", "readwrite");
      db.close();
      const store = tx.objectStore("data");
      const read = store.get(key);
      let result: T;
      tx.oncomplete = () => resolve(result);
      tx.onabort = () =>
        reject(tx.error || Error("Browser storage unavailable."));
      read.onsuccess = () => {
        try {
          result = update(read.result);
          if (result !== read.result) store.put(result, key);
        } catch (error) {
          reject(error);
          tx.abort();
        }
      };
    };
  });
}

export function openBrowserWorkspace(initial?: Snapshot) {
  return access<Snapshot>("workspace", (current) => {
    if (current) return current;
    if (initial) return initial;
    throw Error("Workspace storage was cleared. Reload to start again.");
  });
}

export function saveBrowserWorkspace(next: Snapshot) {
  checkTree(next.rows);
  if (
    next.rows.filter((r) => r.kind === "Profile" && !r.deleted && !r.archived)
      .length !== 1 ||
    next.rows.filter(
      (r) => r.kind === "Session" && r.status === "Active" && !r.deleted,
    ).length > 1
  )
    throw Error("Check the active timer and profile.");
  return access<Snapshot>("workspace", (current) => {
    if (!current || current.revision !== next.revision - 1)
      throw Error("Workspace changed. Refresh before retrying.");
    return next;
  });
}

export async function storeAttachment(file: File) {
  if (file.size > 3145728) throw Error("Maximum file size is 3 MB");
  const type = detect(new Uint8Array(await file.arrayBuffer()));
  if (!type || type[1] !== file.type)
    throw Error("Choose a PNG, JPEG, PDF or plain text file");
  const path = crypto.randomUUID() + "." + type[0];
  await access<File>("file:" + path, () => file);
  return path;
}

export async function downloadAttachment(path: string) {
  const file = await access<File>("file:" + path, (current) => {
    if (!current) throw Error("File missing in this browser.");
    return current;
  });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

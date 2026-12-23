import { ParsedTimeline } from "./types";

const DB_NAME = "timeline_visualizer_db";
const STORE_NAME = "timelines";
const KEY = "active_timeline";

let memoryCache: ParsedTimeline | null = null;

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB not available"));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveActiveTimeline(timeline: ParsedTimeline): Promise<void> {
  memoryCache = timeline;
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(timeline, KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // In-memory cache remains available even if IndexedDB is restricted
  }
}

export async function loadActiveTimeline(): Promise<ParsedTimeline | null> {
  if (memoryCache) return memoryCache;
  try {
    const db = await openDb();
    const result = await new Promise<ParsedTimeline | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(KEY);
      req.onsuccess = () => resolve((req.result as ParsedTimeline) ?? null);
      req.onerror = () => reject(req.error);
    });
    if (result) {
      memoryCache = result;
    }
    return result;
  } catch {
    return memoryCache;
  }
}

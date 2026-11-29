// Snapshot + settings persistence. One JSON file, atomic writes, bounded history.
import fs from "node:fs";
import path from "node:path";

const MAX_SNAPSHOTS = 120;

export function createStore(dir) {
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, "book.json");

  function read() {
    try {
      const raw = fs.readFileSync(file, "utf8");
      const parsed = JSON.parse(raw);
      return {
        settings: { username: "", reminderHour: 20, ...(parsed.settings || {}) },
        snapshots: Array.isArray(parsed.snapshots) ? parsed.snapshots : []
      };
    } catch {
      return { settings: { username: "", reminderHour: 20 }, snapshots: [] };
    }
  }

  function write(data) {
    const tmp = `${file}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(data, null, 1));
    fs.renameSync(tmp, file);
  }

  return {
    settings() {
      return read().settings;
    },
    saveSettings(patch) {
      const data = read();
      data.settings = { ...data.settings, ...patch };
      write(data);
      return data.settings;
    },
    snapshots() {
      return read().snapshots;
    },
    latest() {
      const all = read().snapshots;
      return all.length ? all[all.length - 1] : null;
    },
    addSnapshot(snapshot) {
      const data = read();
      const last = data.snapshots[data.snapshots.length - 1];
      // Same capture minute means the same observation — do not stack duplicates.
      if (last && last.capturedAt.slice(0, 16) === snapshot.capturedAt.slice(0, 16)) {
        data.snapshots[data.snapshots.length - 1] = snapshot;
      } else {
        data.snapshots.push(snapshot);
      }
      if (data.snapshots.length > MAX_SNAPSHOTS) {
        data.snapshots = data.snapshots.slice(-MAX_SNAPSHOTS);
      }
      write(data);
      return snapshot;
    },
    bestStreak() {
      return read().snapshots.reduce((max, s) => Math.max(max, s?.streak?.current || 0), 0);
    }
  };
}

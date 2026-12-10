import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  unlinkSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import { client, databasePath } from "@/db";

function backupDirectory() {
  if (!databasePath) return null;
  return path.join(path.dirname(databasePath), "backups");
}

function dateStamp(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

function keepLatest(directory: string, limit = 14) {
  const files = readdirSync(directory)
    .filter((name) => /^caesar-\d{4}-\d{2}-\d{2}.*\.db$/.test(name))
    .sort()
    .reverse();
  for (const file of files.slice(limit)) {
    try {
      unlinkSync(path.join(directory, file));
    } catch {
      // best effort: старые копии не критичны для запуска
    }
  }
}

async function vacuumInto(destination: string) {
  const escaped = destination.replace(/'/g, "''");
  await client.execute(`VACUUM INTO '${escaped}'`);
}

let automaticBackupPromise: Promise<void> | null = null;

/** Ежедневная копия рядом с SQLite. Не мешает запуску, если диск недоступен. */
export async function ensureAutomaticBackup() {
  const directory = backupDirectory();
  if (!directory) return;
  const target = path.join(directory, `caesar-${dateStamp()}.db`);
  if (existsSync(target) || automaticBackupPromise) return automaticBackupPromise ?? undefined;

  automaticBackupPromise = (async () => {
    try {
      mkdirSync(directory, { recursive: true });
      await vacuumInto(target);
      keepLatest(directory);
    } catch (error) {
      console.warn("automatic_backup", error);
    }
  })();

  try {
    await automaticBackupPromise;
  } finally {
    automaticBackupPromise = null;
  }
}

/** Согласованный снимок базы для скачивания из админ-панели. */
export async function downloadDatabaseBackup() {
  if (!databasePath) {
    throw new Error("Для удалённой базы нужен экспорт через провайдера libSQL.");
  }

  const temporary = path.join(os.tmpdir(), `caesar-backup-${process.pid}-${Date.now()}.db`);
  try {
    await vacuumInto(temporary);
    return readFileSync(temporary);
  } catch (error) {
    await client.execute("PRAGMA wal_checkpoint(TRUNCATE)");
    return readFileSync(databasePath);
  } finally {
    if (existsSync(temporary)) {
      try {
        unlinkSync(temporary);
      } catch {
        // временный файл будет очищен ОС
      }
    }
  }
}

/** Используется как запасной вариант для ежедневной копии. */
export function copyDatabaseFile(target: string) {
  if (!databasePath) throw new Error("Локальная база не настроена.");
  copyFileSync(databasePath, target);
}

const MAX_BACKUP_BYTES = 25 * 1024 * 1024;

export class BackupValidationError extends Error {
  constructor(message: string, readonly status = 400) {
    super(message);
  }
}

const invalidBackup = "ملف النسخة الاحتياطية غير صالح أو غير مخصص لبرنامج Cash-Me";

function isObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export async function readBackup(request: Request): Promise<unknown> {
  const declaredLength = request.headers.get("content-length");
  if (declaredLength && Number(declaredLength) > MAX_BACKUP_BYTES) {
    throw new BackupValidationError("حجم النسخة الاحتياطية يتجاوز الحد المسموح", 413);
  }
  if (!request.body) throw new BackupValidationError(invalidBackup);

  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let text = "";
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BACKUP_BYTES) {
        await reader.cancel();
        throw new BackupValidationError("حجم النسخة الاحتياطية يتجاوز الحد المسموح", 413);
      }
      text += decoder.decode(value, { stream: true });
    }
    text += decoder.decode();
    return JSON.parse(text) as unknown;
  } catch (error) {
    if (error instanceof BackupValidationError) throw error;
    throw new BackupValidationError(invalidBackup);
  } finally {
    reader.releaseLock();
  }
}

export function validateBackup(value: unknown): void {
  if (!isObject(value) || !["CASH ME", "Cash-Me", "CASH YOU"].includes(String(value.application)) || !isObject(value.data)) {
    throw new BackupValidationError(invalidBackup);
  }
  const data = value.data;
  const collections = ["categories", "products", "parties", "users", "invoices", "records"];
  if (!isObject(data.settings) || collections.some((key) => !Array.isArray(data[key]) || !(data[key] as unknown[]).every(isObject))) {
    throw new BackupValidationError(invalidBackup);
  }
  for (const key of ["invoices", "records"]) {
    if ((data[key] as Record<string, unknown>[]).some((row) => typeof row.createdAt !== "string" || !Number.isFinite(Date.parse(row.createdAt)))) {
      throw new BackupValidationError(invalidBackup);
    }
  }
}

import { Types } from "mongoose";

export function toApiDoc<T extends Record<string, unknown>>(doc: T | null): Record<string, unknown> | null {
  if (!doc) return null;
  const maybeDoc = doc as T & { toObject?: () => T };
  const obj = typeof maybeDoc.toObject === "function" ? maybeDoc.toObject() : { ...doc };
  const out: Record<string, unknown> = { ...obj };
  if (out._id) {
    out.id = String(out._id);
    delete out._id;
  }
  delete out.__v;
  delete out.password;
  return out;
}

export function toApiList<T extends Record<string, unknown>>(docs: T[]) {
  return docs.map((d) => toApiDoc(d)!);
}

export function oid(id: string) {
  return Types.ObjectId.isValid(id) ? new Types.ObjectId(id) : id;
}

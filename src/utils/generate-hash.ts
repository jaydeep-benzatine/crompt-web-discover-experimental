import { createHash } from 'node:crypto';

export const generateSha256Hash = (item: any) => {
  return createHash("sha256").update(item).digest("hex");
}
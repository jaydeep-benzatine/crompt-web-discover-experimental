export const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));
export const jitterDelay = () => delay(1000 + Math.random() * 2000); // 1–3s

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function yyyymmdd(d: Date): string {
  return `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}`;
}

function rand4(): string {
  return Math.random().toString(36).slice(2, 6).toUpperCase();
}

export function generateSampleCode(now = new Date()): string {
  return `S${yyyymmdd(now)}-${rand4()}`;
}

export function generateReactionCode(now = new Date()): string {
  return `R${yyyymmdd(now)}-${rand4()}${rand4()}`;
}

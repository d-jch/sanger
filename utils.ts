import { createDefine } from "fresh";

// This specifies the type of "ctx.state" which is used to share
// data among middlewares, layouts and routes.
export interface State {
  shared: string;
  user?: {
    username: string;
    displayName: string;
    role: "user" | "technician";
  };
}

export const define = createDefine<State>();

export function formatDateTime(v: string | undefined | null): string {
  if (!v) return "";
  const d = new Date(v);
  if (!Number.isFinite(d.getTime())) return String(v);
  const pad2 = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${
    pad2(d.getHours())
  }:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;
}

export function requireCurrentUser(state: State): {
  username: string;
  displayName: string;
  role: "user" | "technician";
} {
  const u = state.user;
  if (!u?.username || !u.role) throw new Error("未登录");
  return u;
}

export function requireRole(
  state: State,
  role: "user" | "technician",
): { username: string; displayName: string; role: "user" | "technician" } {
  const u = requireCurrentUser(state);
  if (u.role !== role) throw new Error("无权限");
  return u;
}

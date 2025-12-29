import type { Context } from "fresh";
import type { State } from "../../utils.ts";

export function requireUser(ctx: Context<State>): {
  username: string;
  displayName: string;
} {
  const u = ctx.state.user;
  if (!u?.username) throw new Error("未登录");
  if (u.role !== "user") throw new Error("无权限");
  return { username: u.username, displayName: u.displayName };
}

export function requireTechnician(ctx: Context<State>): {
  username: string;
  displayName: string;
} {
  const u = ctx.state.user;
  if (!u?.username) throw new Error("未登录");
  if (u.role !== "technician") throw new Error("无权限");
  return { username: u.username, displayName: u.displayName };
}

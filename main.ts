import { App, staticFiles } from "fresh";
import { type State } from "./utils.ts";

type Role = "user" | "technician";

function parseCookie(header: string | null): Record<string, string> {
  if (!header) return {};
  const out: Record<string, string> = {};
  for (const part of header.split(";")) {
    const [k, ...rest] = part.trim().split("=");
    if (!k) continue;
    out[k] = rest.join("=");
  }
  return out;
}

function parseRole(v: string): Role | undefined {
  if (v === "user" || v === "technician") return v;
  return undefined;
}

function encodeDevUserCookie(
  u: { username: string; displayName: string; role: Role },
): string {
  const json = JSON.stringify(u);
  return btoa(unescape(encodeURIComponent(json)));
}

function decodeDevUserCookie(
  value: string,
): { username: string; displayName: string; role: Role } | null {
  try {
    const json = decodeURIComponent(escape(atob(value)));
    const parsed = JSON.parse(json) as {
      username?: unknown;
      displayName?: unknown;
      role?: unknown;
    };
    const username = typeof parsed.username === "string"
      ? parsed.username.trim()
      : "";
    const displayName = typeof parsed.displayName === "string"
      ? parsed.displayName.trim()
      : "";
    const role = typeof parsed.role === "string"
      ? parseRole(parsed.role)
      : undefined;
    if (!username || !role) return null;
    return { username, displayName: displayName || username, role };
  } catch {
    return null;
  }
}

export const app = new App<State>();

app.use(staticFiles());

// Pass a shared value from a middleware
app.use(async (ctx) => {
  ctx.state.shared = "hello";

  // External auth (provided by upstream gateway / reverse proxy)
  // Expected headers:
  // - x-current-user-name: string
  // - x-current-user-display-name: string (optional)
  // - x-current-user-role: "user" | "technician"
  const headerName = ctx.req.headers.get("x-current-user-name")?.trim() ?? "";
  const headerDisplayName =
    ctx.req.headers.get("x-current-user-display-name")?.trim() ?? "";
  const headerRole = ctx.req.headers.get("x-current-user-role")?.trim() ?? "";

  if (headerName) {
    const role = parseRole(headerRole) ?? "user";
    ctx.state.user = {
      username: headerName,
      displayName: headerDisplayName || headerName,
      role,
    };
  }

  // Dev-only fallback for local testing without upstream auth
  // Enable with: export SANGER_DEV_AUTH=1
  // Switch in URL:
  // - ?devName=test_user&devRole=user
  // - ?devName=test_tech&devRole=technician
  // - (optional) ?devDisplayName=张三
  const devAuth = (Deno.env.get("SANGER_DEV_AUTH") ?? "") === "1";
  let devUserFromUrl:
    | { username: string; displayName: string; role: Role }
    | undefined;

  if (devAuth && !ctx.state.user) {
    const url = new URL(ctx.req.url);
    const rawDevName = url.searchParams.get("devName");
    const rawDevDisplayName = url.searchParams.get("devDisplayName");
    const rawDevRole = url.searchParams.get("devRole");

    const hasDevParams = (rawDevName?.trim() ?? "") !== "" ||
      (rawDevDisplayName?.trim() ?? "") !== "" ||
      (rawDevRole?.trim() ?? "") !== "";

    // Strict mode: do NOT auto-inject a test identity unless explicitly requested
    // via URL params. However, once explicitly chosen, persist it via cookie so
    // POST requests to /api/* don't lose identity.
    if (hasDevParams) {
      const devName = (rawDevName ?? "test_user").trim();
      const devDisplayName = (rawDevDisplayName ?? "").trim();
      const devRole = parseRole(rawDevRole ?? "") ?? "user";
      devUserFromUrl = {
        username: devName || "test_user",
        displayName: devDisplayName || devName || "测试用户",
        role: devRole,
      };
      ctx.state.user = devUserFromUrl;
    } else {
      const cookies = parseCookie(ctx.req.headers.get("cookie"));
      const cookieUser = decodeDevUserCookie(cookies["sanger_dev_user"] ?? "");
      if (cookieUser) ctx.state.user = cookieUser;
    }
  }

  const res = await ctx.next();
  if (devAuth && devUserFromUrl) {
    const value = encodeDevUserCookie(devUserFromUrl);
    res.headers.append(
      "set-cookie",
      `sanger_dev_user=${value}; Path=/; HttpOnly; SameSite=Lax`,
    );
  }
  return res;
});

// Include file-system based routes here
app.fsRoutes();

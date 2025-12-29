import { define, requireRole } from "../../utils.ts";
import BarcodeLabels from "../../islands/BarcodeLabels.tsx";

function sanitizeCode(input: string): string {
  // Users sometimes paste URLs with a second '?' (or '&') into the value.
  // Example: sampleCode=S2025...-XXXX?devName=...
  return input.split(/[?&#]/, 1)[0].trim();
}

export const handler = define.handlers({
  GET(ctx) {
    try {
      requireRole(ctx.state, "technician");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "无权限";
      return new Response(msg, { status: msg === "未登录" ? 401 : 403 });
    }

    const url = new URL(ctx.req.url);
    const codes = url.searchParams.getAll("sampleCode")
      .map((s) => sanitizeCode(s))
      .filter(Boolean);

    return { data: { codes } };
  },
});

export default define.page<typeof handler>(function ManageLabels(props) {
  const { codes } = props.data;
  return (
    <div class="px-4 py-8 mx-auto min-h-screen">
      <div class="max-w-3xl mx-auto">
        <h1 class="text-2xl font-bold">打印条码</h1>
        <p class="mt-2 text-sm opacity-70">
          使用浏览器“打印”功能即可，每个标签为 CODE128。
        </p>
        <div class="mt-4">
          <BarcodeLabels codes={codes} />
        </div>
      </div>
    </div>
  );
});

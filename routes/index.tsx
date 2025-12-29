import { define } from "../utils.ts";

export const handler = define.handlers({
  GET(ctx) {
    const u = ctx.state.user;

    if (u?.role === "user") {
      return new Response(null, {
        status: 303,
        headers: { location: "/submit" },
      });
    }
    if (u?.role === "technician") {
      return new Response(null, {
        status: 303,
        headers: { location: "/manage/samples" },
      });
    }

    return { data: { shared: ctx.state.shared } };
  },
});

export default define.page<typeof handler>(function Home(props) {
  return (
    <div class="px-4 py-8 mx-auto min-h-screen">
      <div class="max-w-3xl mx-auto">
        <h1 class="text-2xl font-bold">Sanger测序管理</h1>
        <p class="mt-2 text-sm opacity-70">未获取到统一认证用户信息。</p>
        <p class="mt-1 text-sm opacity-70">Shared: {props.data.shared}</p>
      </div>
    </div>
  );
});

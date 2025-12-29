import { define } from "../../utils.ts";

export const handler = define.handlers({
  POST() {
    return new Response("本系统不提供登出接口，请使用统一认证。", {
      status: 404,
    });
  },
});

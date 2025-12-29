import { define } from "../../utils.ts";

export const handler = define.handlers({
  POST(_ctx) {
    return new Response("本系统不提供登录接口，请使用统一认证。", {
      status: 404,
    });
  },
});

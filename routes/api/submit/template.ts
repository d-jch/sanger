import { define } from "../../../utils.ts";
import { join } from "jsr:@std/path@^1.1.4/join";

export const handler = define.handlers({
  async GET() {
    const fsPath = join(Deno.cwd(), "static", "sanger_example.xlsx");
    const bytes = await Deno.readFile(fsPath);

    return new Response(bytes, {
      headers: {
        "content-type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "content-disposition": `attachment; filename="sanger_example.xlsx"`,
      },
    });
  },
});

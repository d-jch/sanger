import { useSignal } from "@preact/signals";

export default function ScanInput() {
  const code = useSignal("");
  const busy = useSignal(false);

  return (
    <form
      class="mt-2 flex gap-2"
      onSubmit={async (e) => {
        e.preventDefault();
        const v = code.value.trim();
        if (!v || busy.value) return;
        busy.value = true;
        try {
          const res = await fetch("/api/manage/scan", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ code: v }),
          });
          const json = await res.json().catch(() => ({}));
          if (res.ok) {
            alert(`已更新：${json.updated ?? ""}`.trim());
          } else {
            alert(`失败：${json.error ?? "未知错误"}`);
          }
          code.value = "";
        } finally {
          busy.value = false;
        }
      }}
    >
      <input
        class="border px-3 py-2 flex-1"
        name="code"
        value={code.value}
        onInput={(
          e,
        ) => (code.value = (e.currentTarget as HTMLInputElement).value)}
        placeholder="扫描/输入样品编号或反应编号"
      />
      <button class="border px-3 py-2" type="submit" disabled={busy.value}>
        {busy.value ? "处理中..." : "确认"}
      </button>
    </form>
  );
}

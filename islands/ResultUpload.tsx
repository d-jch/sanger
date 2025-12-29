import { useRef } from "preact/hooks";
import { useSignal } from "@preact/signals";

export default function ResultUpload(props: { reactionCode: string }) {
  const inputRef = useRef(null as HTMLInputElement | null);
  const busy = useSignal(false);

  return (
    <div class="flex items-center gap-2">
      <input
        ref={inputRef}
        type="file"
        accept=".ab1"
        class="hidden"
        onChange={async () => {
          const f = inputRef.current?.files?.[0];
          if (!f) return;
          if (busy.value) return;
          busy.value = true;
          try {
            const fd = new FormData();
            fd.set("reactionCode", props.reactionCode);
            fd.set("file", f);

            const res = await fetch("/api/manage/results/upload", {
              method: "POST",
              body: fd,
              headers: { Accept: "application/json" },
            });

            if (!res.ok) {
              const text = await res.text();
              alert(text || "上传失败");
              return;
            }

            // 上传成功后刷新列表，确保完成时间/结果列更新
            location.reload();
          } catch (e) {
            alert(e instanceof Error ? e.message : "上传失败");
          } finally {
            busy.value = false;
            if (inputRef.current) inputRef.current.value = "";
          }
        }}
      />

      <button
        type="button"
        class="border px-3 py-1"
        disabled={busy.value}
        onClick={() => inputRef.current?.click()}
      >
        {busy.value ? "上传中..." : "上传"}
      </button>
    </div>
  );
}

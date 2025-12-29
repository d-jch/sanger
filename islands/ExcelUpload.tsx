import { useRef } from "preact/hooks";
import { useSignal } from "@preact/signals";

export default function ExcelUpload() {
  const formRef = useRef(null as HTMLFormElement | null);
  const inputRef = useRef(null as HTMLInputElement | null);
  const fileName = useSignal("");

  return (
    <form
      ref={formRef}
      class="mt-2 flex flex-col gap-3"
      action="/api/submit/excel"
      method="post"
      encType="multipart/form-data"
    >
      <input
        ref={inputRef}
        type="file"
        name="file"
        accept=".xlsx"
        required
        class="hidden"
        onChange={() => {
          const f = inputRef.current?.files?.[0];
          fileName.value = f?.name ?? "";
          if (f) formRef.current?.requestSubmit();
        }}
      />

      <button
        type="button"
        class="border px-3 py-2"
        onClick={() => inputRef.current?.click()}
      >
        上传 Excel
      </button>

      {fileName.value
        ? <p class="text-sm opacity-70">已选择：{fileName.value}</p>
        : <p class="text-sm opacity-70">请选择 .xlsx 文件上传。</p>}
    </form>
  );
}

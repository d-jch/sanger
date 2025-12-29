import { useMemo, useRef } from "preact/hooks";
import { useSignal } from "@preact/signals";

export type PrimerRow = {
  reactionCode?: string;
  primerName: string;
  primerType: "通用" | "自带" | "合成" | string;
  primerSequence?: string;
};

export type CommonPrimer = {
  name: string;
  sequence: string;
};

export default function PrimerListEditor(props: {
  commonPrimers: CommonPrimer[];
  initialPrimers?: PrimerRow[];
  disabled?: boolean;
  includeReactionCode?: boolean;
}) {
  const disabled = props.disabled ?? false;
  const includeReactionCode = props.includeReactionCode ?? false;

  const primers = useSignal<PrimerRow[]>(props.initialPrimers ?? []);

  const dialogRef = useRef<HTMLDialogElement>(null);
  const tab = useSignal<"通用" | "自带" | "合成">("通用");

  // 通用引物选择（多选）
  const selectedCommonNames = useSignal<Set<string>>(new Set());
  const commonQuery = useSignal("");

  // 自带 / 合成
  const customName = useSignal("");
  const customSeq = useSignal("");

  const commonByName = useMemo(() => {
    const m = new Map<string, string>();
    for (const p of props.commonPrimers) m.set(p.name, p.sequence);
    return m;
  }, [props.commonPrimers]);

  const open = () => {
    if (disabled) return;
    selectedCommonNames.value = new Set();
    commonQuery.value = "";
    customName.value = "";
    customSeq.value = "";
    tab.value = "通用";
    dialogRef.current?.showModal();
  };

  const close = () => dialogRef.current?.close();

  const addUniversal = () => {
    const names = Array.from(selectedCommonNames.value);
    if (names.length === 0) {
      alert("请至少选择 1 个通用引物");
      return;
    }

    const next = [...primers.value];
    for (const name of names) {
      const seq = commonByName.get(name);
      next.push({ primerType: "通用", primerName: name, primerSequence: seq });
    }
    primers.value = next;
    close();
  };

  const addCustom = (type: "通用" | "自带" | "合成") => {
    if (type === "通用") return;
    const name = customName.value.trim();
    const seq = customSeq.value.trim();
    if (!name) {
      alert("引物名称 必填");
      return;
    }
    if (type === "合成" && !seq) {
      alert("引物序列：合成引物必填");
      return;
    }

    primers.value = [...primers.value, {
      primerType: type,
      primerName: name,
      primerSequence: seq || undefined,
    }];
    close();
  };

  const removeAt = (idx: number) => {
    const next = primers.value.slice();
    next.splice(idx, 1);
    primers.value = next;
  };

  return (
    <div class="mt-2">
      <div class="flex items-center justify-between">
        <div class="font-semibold">引物</div>
        <button
          type="button"
          class={disabled ? "border px-3 py-2 opacity-40" : "border px-3 py-2"}
          onClick={open}
          disabled={disabled}
        >
          添加引物
        </button>
      </div>

      <div class="mt-2 overflow-x-auto">
        <table class="min-w-full border text-sm">
          <thead>
            <tr class="border-b">
              <th class="text-left p-2">引物名称</th>
              <th class="text-left p-2">类型</th>
              <th class="text-left p-2">序列</th>
              <th class="text-left p-2">操作</th>
            </tr>
          </thead>
          <tbody>
            {primers.value.length === 0
              ? (
                <tr class="border-b">
                  <td class="p-2 opacity-70" colSpan={4}>
                    （请添加引物）
                  </td>
                </tr>
              )
              : primers.value.map((p, idx) => (
                <tr
                  class="border-b"
                  key={`${p.primerType}-${p.primerName}-${idx}`}
                >
                  <td class="p-2 whitespace-nowrap">{p.primerName}</td>
                  <td class="p-2 whitespace-nowrap">{p.primerType}</td>
                  <td class="p-2 break-all">{p.primerSequence ?? ""}</td>
                  <td class="p-2 whitespace-nowrap">
                    <button
                      type="button"
                      class={disabled ? "opacity-40" : "underline"}
                      onClick={() => removeAt(idx)}
                      disabled={disabled}
                    >
                      删除
                    </button>

                    {includeReactionCode
                      ? (
                        <input
                          type="hidden"
                          name="reactionCode"
                          value={p.reactionCode ?? ""}
                        />
                      )
                      : null}
                    <input
                      type="hidden"
                      name="primerType"
                      value={p.primerType}
                    />
                    <input
                      type="hidden"
                      name="primerName"
                      value={p.primerName}
                    />
                    <input
                      type="hidden"
                      name="primerSequence"
                      value={p.primerSequence ?? ""}
                    />
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      <dialog ref={dialogRef} class="border p-0">
        <div class="p-4 min-w-[320px]">
          <div class="flex gap-2 text-sm">
            <button
              type="button"
              class={tab.value === "通用"
                ? "border px-3 py-2"
                : "underline px-3 py-2"}
              onClick={() => (tab.value = "通用")}
            >
              通用
            </button>
            <button
              type="button"
              class={tab.value === "自带"
                ? "border px-3 py-2"
                : "underline px-3 py-2"}
              onClick={() => (tab.value = "自带")}
            >
              自带
            </button>
            <button
              type="button"
              class={tab.value === "合成"
                ? "border px-3 py-2"
                : "underline px-3 py-2"}
              onClick={() => (tab.value = "合成")}
            >
              合成
            </button>
          </div>

          <div class={tab.value === "通用" ? "mt-4" : "mt-4 hidden"}>
            <div class="text-sm opacity-70">可多选</div>
            <div class="mt-2">
              <input
                class="border px-3 py-2 w-full"
                placeholder="搜索通用引物（名称/序列）"
                value={commonQuery.value}
                onInput={(e) => {
                  commonQuery.value =
                    (e.currentTarget as HTMLInputElement).value;
                }}
              />
            </div>
            <div class="mt-2 max-h-60 overflow-auto border p-2">
              {props.commonPrimers.length === 0
                ? <div class="text-sm opacity-70">（暂无通用引物）</div>
                : props.commonPrimers
                  .filter((p) => {
                    const q = commonQuery.value.trim();
                    if (!q) return true;
                    return p.name.includes(q) || p.sequence.includes(q);
                  })
                  .map((p) => (
                    <label class="flex gap-2 items-start py-1" key={p.name}>
                      <input
                        type="checkbox"
                        checked={selectedCommonNames.value.has(p.name)}
                        onChange={(e) => {
                          const checked =
                            (e.currentTarget as HTMLInputElement).checked;
                          const next = new Set(selectedCommonNames.value);
                          if (checked) {
                            next.add(p.name);
                          } else next.delete(p.name);
                          selectedCommonNames.value = next;
                        }}
                      />
                      <span class="text-sm">
                        <div class="whitespace-nowrap">{p.name}</div>
                        <div class="text-xs opacity-70 break-all">
                          {p.sequence}
                        </div>
                      </span>
                    </label>
                  ))}
            </div>
            <div class="mt-4 flex justify-end gap-2">
              <button
                type="button"
                class="border px-3 py-2"
                onClick={addUniversal}
              >
                添加
              </button>
              <button
                type="button"
                class="border px-3 py-2"
                onClick={close}
              >
                取消
              </button>
            </div>
          </div>

          <div class={tab.value === "通用" ? "mt-4 hidden" : "mt-4"}>
            <label class="text-sm">引物名称 *</label>
            <input
              class="border px-3 py-2 w-full mt-1"
              value={customName.value}
              onInput={(
                e,
              ) => (customName.value =
                (e.currentTarget as HTMLInputElement).value)}
            />

            <label class="text-sm mt-3 block">
              引物序列{tab.value === "合成" ? " *" : ""}
            </label>
            <input
              class="border px-3 py-2 w-full mt-1"
              value={customSeq.value}
              onInput={(
                e,
              ) => (customSeq.value =
                (e.currentTarget as HTMLInputElement).value)}
            />

            <div class="mt-4 flex justify-end gap-2">
              <button
                type="button"
                class="border px-3 py-2"
                onClick={() => addCustom(tab.value)}
              >
                添加
              </button>
              <button
                type="button"
                class="border px-3 py-2"
                onClick={close}
              >
                取消
              </button>
            </div>
          </div>
        </div>
      </dialog>
    </div>
  );
}

import { useEffect, useRef } from "preact/hooks";

type Props = {
  checkboxName: string;
  selectAllSelector?: string;
  skipDisabled?: boolean;
};

export default function MultiSelectEnhancer(props: Props) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const form = root.closest("form");
    if (!form) return;

    const selectAllSelector = props.selectAllSelector ??
      'input[type="checkbox"][data-select-all]';
    const skipDisabled = props.skipDisabled ?? false;

    const getBoxes = (): HTMLInputElement[] =>
      Array.from(
        form.querySelectorAll(
          `input[type="checkbox"][name="${props.checkboxName}"]`,
        ),
      );

    const getSelectableBoxes = (): HTMLInputElement[] => {
      const boxes = getBoxes();
      if (!skipDisabled) return boxes;
      return boxes.filter((b) => !b.disabled);
    };

    const getSelectAll = (): HTMLInputElement | null =>
      form.querySelector(selectAllSelector);

    const syncSelectAll = () => {
      const selectAll = getSelectAll();
      if (!selectAll) return;
      const boxes = getSelectableBoxes();
      if (boxes.length === 0) {
        selectAll.checked = false;
        selectAll.indeterminate = false;
        return;
      }
      const checkedCount = boxes.filter((b) => b.checked).length;
      selectAll.checked = checkedCount === boxes.length;
      selectAll.indeterminate = checkedCount > 0 && checkedCount < boxes.length;
    };

    let lastIndex = -1;

    const onSelectAllChange = () => {
      const selectAll = getSelectAll();
      if (!selectAll) return;
      const boxes = getSelectableBoxes();
      for (const b of boxes) b.checked = selectAll.checked;
      lastIndex = -1;
      syncSelectAll();
    };

    const onBoxClick = (ev: MouseEvent) => {
      const t = ev.target as Element | null;
      if (!t) return;
      if (!(t instanceof HTMLInputElement)) return;
      if (t.type !== "checkbox") return;
      if (t.name !== props.checkboxName) return;
      if (skipDisabled && t.disabled) return;

      const boxes = getSelectableBoxes();
      const idx = boxes.indexOf(t);
      if (idx < 0) return;

      if (ev.shiftKey && lastIndex >= 0) {
        const start = Math.min(lastIndex, idx);
        const end = Math.max(lastIndex, idx);
        for (let i = start; i <= end; i++) {
          const b = boxes[i];
          if (!b) continue;
          b.checked = t.checked;
        }
      }
      lastIndex = idx;
      syncSelectAll();
    };

    const selectAll = getSelectAll();
    selectAll?.addEventListener("change", onSelectAllChange);
    form.addEventListener("click", onBoxClick);

    // initial
    syncSelectAll();

    return () => {
      selectAll?.removeEventListener("change", onSelectAllChange);
      form.removeEventListener("click", onBoxClick);
    };
  }, [props.checkboxName, props.selectAllSelector, props.skipDisabled]);

  return <div ref={rootRef} />;
}

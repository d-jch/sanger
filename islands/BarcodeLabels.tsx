import { useEffect } from "preact/hooks";

function sanitizeCode(input: string): string {
  return input.split(/[?&#]/, 1)[0].trim();
}

export default function BarcodeLabels(props: { codes: string[] }) {
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const mod = await import("jsbarcode");
      const JsBarcode = (mod as unknown as { default?: unknown }).default ??
        mod;
      const render = JsBarcode as (
        element: SVGSVGElement,
        text: string,
        options?: Record<string, unknown>,
      ) => void;

      if (cancelled) return;

      props.codes.forEach((code, i) => {
        const el = document.getElementById(`barcode-${i}`) as
          | SVGSVGElement
          | null;
        if (!el) return;
        try {
          render(el, sanitizeCode(code), {
            format: "CODE128",
            displayValue: true,
            height: 40,
            margin: 0,
          });
        } catch {
          // ignore rendering errors per-label
        }
      });
    })();

    return () => {
      cancelled = true;
    };
  }, [props.codes.join("|")]);

  if (props.codes.length === 0) {
    return <p class="text-sm opacity-70">(no samples selected)</p>;
  }

  return (
    <div class="grid grid-cols-1 gap-3">
      {props.codes.map((c, i) => (
        <div class="border p-3" key={c}>
          <svg id={`barcode-${i}`} />
        </div>
      ))}
    </div>
  );
}

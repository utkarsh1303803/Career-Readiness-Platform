import { useLayoutEffect, useRef, useState } from "react";
import { ArrowRight, X, type LucideIcon } from "lucide-react";
type Command = {
  label: string;
  Icon: LucideIcon;
  keywords?: string;
  action: () => void;
};
export function CommandPalette({
  entries,
  onClose,
  browse = false,
}: {
  entries: Command[];
  onClose: () => void;
  browse?: boolean;
}) {
  const [term, search] = useState("");
  const ref = useRef<HTMLDialogElement>(null);
  const results = entries.filter((e) =>
    (e.label + " " + (e.keywords ?? ""))
      .toLowerCase()
      .includes(term.trim().toLowerCase()),
  );
  useLayoutEffect(() => {
    const modal = ref.current!;
    modal.showModal();
    modal.querySelector("input")?.focus();
    return () => {
      modal.close();
    };
  }, []);
  function run(e: Command) {
    onClose();
    e.action();
  }
  return (
    <dialog
      className="pw-dialog"
      ref={ref}
      aria-label="Workspace navigation"
      onCancel={onClose}
    >
      <button
        className="pw-icon"
        aria-label="Close navigation"
        onClick={onClose}
      >
        <X />
      </button>
      <h2>{browse ? "Workspace menu" : "Quick search"}</h2>
      <input
        type="search"
        placeholder="Find a page"
        aria-label="Find a page"
        value={term}
        onChange={(e) => search(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.nativeEvent.isComposing && results[0]) {
            e.preventDefault();
            run(results[0]);
          }
          if (e.key === "ArrowDown") {
            e.preventDefault();
            ref.current
              ?.querySelector<HTMLButtonElement>(".pw-command")
              ?.focus();
          }
        }}
      />
      {results.map(({ label, Icon }, i) => (
        <button
          type="button"
          className="pw-command"
          key={label}
          onClick={() => run(results[i])}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              const next = i + (e.key === "ArrowUp" ? -1 : 1);
              if (next < 0) ref.current?.querySelector("input")?.focus();
              else
                ref.current
                  ?.querySelectorAll<HTMLButtonElement>(".pw-command")
                  [next]?.focus();
            }
          }}
        >
          <Icon size={19} />
          {label}
          <ArrowRight size={15} />
        </button>
      ))}
      {!results.length && (
        <p role="status">No matches. Try a shorter search.</p>
      )}
    </dialog>
  );
}

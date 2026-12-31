import {
  useState,
  useLayoutEffect,
  useEffect,
  useRef,
  useId,
  type ReactNode,
  type ButtonHTMLAttributes,
  type ComponentProps,
} from "react";
import { X, Search, Check, ChevronDown, type LucideIcon } from "lucide-react";
import { Sparkline } from "../charts";
import { clamp } from "../charts/math";
import "./kit.css";
type Content = { children: ReactNode };
type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "quiet";
};
export function Button({
  variant = "primary",
  className = "",
  ...props
}: ButtonProps) {
  return (
    <button
      type="button"
      className={"kit-button " + variant + " " + className}
      {...props}
    />
  );
}
export function IconButton({
  label,
  ...props
}: ButtonProps & { label: string }) {
  return (
    <Button variant="secondary" aria-label={label} title={label} {...props} />
  );
}
export function Card({
  variant = "flat",
  className = "",
  children,
}: Content & {
  variant?: "flat" | "elevated" | "glass" | "gradient";
  className?: string;
}) {
  return (
    <section className={"kit-card " + variant + " " + className}>
      {children}
    </section>
  );
}
export function Badge({
  children,
  tone = "blue",
}: Content & { tone?: "green" | "amber" | "red" | "blue" }) {
  return <span className={"kit-badge " + tone}>{children}</span>;
}
export function EvidenceBadge({
  type,
}: {
  type: "ASSESSED" | "SELF_DECLARED" | "DEMONSTRATED" | "MISSING";
}) {
  return type === "ASSESSED" ? (
    <Badge tone="green">
      <Check size={14} />
      Assessed
    </Badge>
  ) : type === "SELF_DECLARED" ? (
    <Badge tone="amber">Self-declared</Badge>
  ) : type === "MISSING" ? (
    <Badge tone="red">Missing</Badge>
  ) : (
    <Badge>Demonstrated</Badge>
  );
}
export function Chip({
  children,
  active,
  onClick,
}: Content & { active: boolean; onClick: () => void }) {
  return (
    <button
      className="kit-chip"
      aria-pressed={active}
      onClick={onClick}
      type="button"
    >
      {active && <Check size={14} />}
      {children}
    </button>
  );
}
export function Avatar({ name }: { name: string }) {
  return (
    <span className="kit-avatar" role="img" aria-label={name}>
      {name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((n) => n[0])
        .join("")
        .toUpperCase()}
    </span>
  );
}
export function StatCard({
  icon: Icon,
  label,
  value,
  helper,
  trend,
  trendLabel,
}: {
  icon: LucideIcon;
  label: string;
  value: number;
  helper: string;
  trend: number[];
  trendLabel?: string;
}) {
  const [count, set] = useState(value);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      set(value);
      return;
    }
    const start = performance.now();
    let id: number;
    function tick(time: number) {
      const t = clamp(time - start, 280) / 280;
      set(Math.round(value * (1 - (1 - t) ** 3)));
      if (t < 1) id = requestAnimationFrame(tick);
    }
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [value]);
  return (
    <Card variant="elevated" className="kit-stat">
      <div>
        <span>
          <Icon size={19} />
        </span>
        {label}
      </div>
      <div>
        <b aria-label={String(value)}>{count}</b>
        {trend.length > 1 && (
          <Sparkline label={trendLabel ?? label + " trend"} values={trend} />
        )}
      </div>
      <p>{helper}</p>
    </Card>
  );
}
export function Tabs({
  items,
  value,
  onChange,
  label,
}: {
  items: string[];
  value: string;
  onChange: (v: string) => void;
  label: string;
}) {
  return (
    <div className="kit-tabs" role="group" aria-label={label}>
      {items.map((item, i) => (
        <button
          type="button"
          key={item}
          aria-pressed={item === value}
          onClick={() => onChange(item)}
          onKeyDown={(e) => {
            if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
            const next =
              (i + (e.key === "ArrowRight" ? 1 : -1) + items.length) %
              items.length;
            e.currentTarget.parentElement
              ?.querySelectorAll("button")
              [next].focus();
            onChange(items[next]);
          }}
        >
          {item}
        </button>
      ))}
    </div>
  );
}
export function SearchBox({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="kit-search">
      <Search size={18} />
      <input
        type="search"
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
export function Switch({
  checked,
  label,
  onChange,
}: {
  checked: boolean;
  label: string;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      className="kit-switch"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
    >
      <span />
      {label}
    </button>
  );
}
export function ProgressBar({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <div className="kit-progress">
      <div>
        {label}
        <b>{clamp(value)}%</b>
      </div>
      <progress aria-label={label} value={clamp(value)} max={100} />
    </div>
  );
}
export function Stepper({ steps, index }: { steps: string[]; index: number }) {
  return (
    <ol className="kit-steps">
      {steps.map((s, i) => (
        <li key={s} aria-current={index === i ? "step" : undefined}>
          <b>{i < index ? <Check size={15} /> : i + 1}</b>
          {s}
        </li>
      ))}
    </ol>
  );
}
export function Timeline({
  items,
}: {
  items: { time: string; label: string }[];
}) {
  return (
    <ol className="kit-timeline">
      {items.map(({ time, label }, i) => (
        <li key={i}>
          <b>{label}</b>
          <p>{time}</p>
        </li>
      ))}
    </ol>
  );
}
export function Skeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div
      className="pw-loading kit-loading"
      role="status"
      aria-label="Loading results"
    >
      {Array.from({ length: Math.max(rows, 5) }, (_, i) => (
        <div key={i} />
      ))}
    </div>
  );
}
type StateProps = { title: string; message: string; action: ReactNode };
export function EmptyState({
  title,
  message,
  action,
  error = false,
}: StateProps & { error?: boolean }) {
  return (
    <div className="kit-empty">
      <svg
        viewBox="0 0 120 76"
        width="110"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        aria-hidden="true"
      >
        <ellipse
          cx="60"
          cy="64"
          rx="48"
          ry="7"
          opacity=".18"
          fill="currentColor"
          stroke="none"
        />
        <rect
          x="25"
          y="9"
          width="64"
          height="49"
          rx="9"
          transform="rotate(-8 57 34)"
          fill="var(--panel)"
        />
        <path d="M37 25l36-5m-34 15 25-3M41 45l16-2" />
        <circle cx="86" cy="47" r="16" fill="var(--panel)" />
        {error ? <path d="M86 38v11m0 4v3" /> : <path d="M78 47h16m-8-8v16" />}
      </svg>
      <h3>{title}</h3>
      <p>{message}</p>
      {action}
    </div>
  );
}
export function ErrorState(props: StateProps) {
  return (
    <div className="kit-error">
      <EmptyState {...props} error />
    </div>
  );
}
export function Tooltip({ text, children }: Content & { text: string }) {
  const id = useId();
  return (
    <span className="kit-tip" tabIndex={0} aria-describedby={id}>
      {children}
      <span id={id} role="tooltip">
        {text}
      </span>
    </span>
  );
}
export function Dropdown({
  label,
  value,
  items,
  onChange,
}: {
  label: string;
  value: string;
  items: string[];
  onChange: (v: string) => void;
}) {
  return (
    <label className="kit-select">
      {label}
      <span>
        <select value={value} onChange={(e) => onChange(e.target.value)}>
          {items.map((i) => (
            <option key={i}>{i}</option>
          ))}
        </select>
        <ChevronDown size={16} />
      </span>
    </label>
  );
}
type OverlayProps = Content & { title: string; onClose: () => void };
export function Modal({
  title,
  onClose,
  children,
  kind = "modal",
}: OverlayProps & { kind?: "modal" | "drawer" | "bottom" }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useLayoutEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => {
      el.close();
    };
  }, []);
  return (
    <dialog
      className={"kit-dialog " + kind}
      ref={ref}
      aria-labelledby={id}
      onCancel={onClose}
    >
      <div>
        <h2 id={id}>{title}</h2>
        <IconButton label="Close" onClick={onClose}>
          <X size={18} />
        </IconButton>
      </div>
      {children}
    </dialog>
  );
}
export function Drawer(props: OverlayProps) {
  return <Modal {...props} kind="drawer" />;
}
export function BottomSheet(props: OverlayProps) {
  return <Modal {...props} kind="bottom" />;
}
export function Toast({
  children,
  onClose,
}: Content & { onClose: () => void }) {
  return (
    <div className="kit-toast">
      <span role="status">{children}</span>
      <IconButton label="Dismiss" onClick={onClose}>
        <X size={16} />
      </IconButton>
    </div>
  );
}
export function Table({ children, ...props }: ComponentProps<"table">) {
  return (
    <div
      className="kit-table"
      tabIndex={0}
      role="region"
      aria-label={props["aria-label"]}
    >
      <table {...props}>{children}</table>
    </div>
  );
}

import { useState } from "react";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import "./lists.css";

export function useList() {
  const [state, set] = useState({ scope: "", text: "", filter: "", page: 0 });
  return function pageFor<T>(
    rows: T[],
    label: string,
    text: (r: T) => string,
    group: (r: T) => string,
    scope = label,
    size = 12,
    external = false,
    initialIndex = 0,
  ) {
    const current =
      state.scope === scope
        ? state
        : {
            scope,
            text: "",
            filter: "",
            page: Math.floor(Math.max(0, initialIndex) / size),
          };
    const choices = [...new Set(rows.map(group).filter(Boolean))];
    const filter = choices.includes(current.filter) ? current.filter : "";
    const matches = rows.filter(
      (r) =>
        (!filter || group(r) === filter) &&
        text(r).toLowerCase().includes(current.text.trim().toLowerCase()),
    );
    const pages = Math.ceil(matches.length / size);
    const page = Math.max(0, Math.min(current.page, pages - 1));
    const start = page * size;
    const tools = rows.length > 0 && (
      <div className="listTools" role="group" aria-label={label + " controls"}>
        {!external && (
          <label>
            <Search size={16} />
            <input
              aria-label={"Search " + label}
              type="search"
              placeholder={"Search " + label}
              value={current.text}
              onChange={(e) =>
                set({ ...current, text: e.target.value, page: 0 })
              }
            />
          </label>
        )}
        {choices.length > 1 && (
          <select
            aria-label={"Filter " + label}
            value={filter}
            onChange={(e) =>
              set({ ...current, filter: e.target.value, page: 0 })
            }
          >
            <option value="">All groups</option>
            {choices.map((c) => (
              <option key={c} value={c}>
                {c.toLowerCase().replaceAll("_", " ")}
              </option>
            ))}
          </select>
        )}
        <span role="status">
          {matches.length
            ? start +
              1 +
              "\u2013" +
              Math.min(start + size, matches.length) +
              " of " +
              matches.length
            : "No matches"}
        </span>
        {pages > 1 && (
          <>
            <button
              type="button"
              aria-label={"Previous " + label}
              disabled={!page}
              onClick={() => set({ ...current, page: page - 1 })}
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              aria-label={"Next " + label}
              disabled={page >= pages - 1}
              onClick={() => set({ ...current, page: page + 1 })}
            >
              <ChevronRight size={18} />
            </button>
          </>
        )}
      </div>
    );
    return { items: matches.slice(start, start + size), tools, start };
  };
}

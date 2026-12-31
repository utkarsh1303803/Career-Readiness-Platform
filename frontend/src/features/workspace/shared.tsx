import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../../api/client";
import { isAxiosError } from "axios";
import "./workspace.css";

export type Dept = {
  id: number;
  collegeId: number;
  name: string;
  programme: string;
};
export type Named = { id: number; name: string };
export async function read<T>(url: string) {
  return (await api.get<T>(url)).data;
}
export async function catalog() {
  const rows: Named[] = [];
  for (let page = 0; ; page++) {
    const data = await read<{ items: Named[]; totalElements: number }>(
      "/skills?size=100&page=" + page,
    );
    rows.push(...data.items);
    if (!data.items.length || rows.length >= data.totalElements) return rows;
  }
}
export function useSave() {
  const cache = useQueryClient();
  const mutation = useMutation({
    mutationFn: async ({
      method,
      url,
      body,
    }: {
      method: string;
      url: string;
      body?: unknown;
    }) => api.request({ method, url, data: body }),
    onSuccess: () => cache.invalidateQueries(),
  });
  const e = mutation.error;
  return {
    save: mutation.mutateAsync,
    busy: mutation.isPending,
    message: e
      ? isAxiosError(e) && e.response?.status === 409
        ? "This item already exists, is in use, or cannot be changed."
        : "Unable to save. Check the submitted values and try again."
      : mutation.isSuccess
        ? "Saved"
        : "",
  };
}
export function dept(d: Dept) {
  return d.name + " / " + d.programme;
}
export function Bar({ value, total }: { value: number; total: number }) {
  return (
    <div className="meter">
      <progress value={value} max={total || 1} />
      <b>{total ? Math.round((value * 100) / total) + "%" : "No data"}</b>
    </div>
  );
}

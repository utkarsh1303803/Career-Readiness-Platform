import axios from "axios";
import { useEffect, useRef, useState } from "react";

export async function waitForBackend(signal: AbortSignal) {
  const deadline = Date.now() + 120000;
  while (Date.now() < deadline && !signal.aborted) {
    try {
      const res = await axios.get("/api/ready", {
        signal,
        timeout: Math.min(15000, Math.max(1, deadline - Date.now())),
        headers: { "Cache-Control": "no-cache" },
      });
      if (res.data?.status === "UP") return;
      if (typeof res.data === "string" && res.data.includes("<!doctype html>"))
        break;
    } catch (error) {
      if (
        axios.isAxiosError(error) &&
        error.response &&
        error.response.status < 500
      )
        break;
    }
    if (!signal.aborted)
      await new Promise((resolve) => setTimeout(resolve, 2500));
  }
  throw new Error("Backend unavailable");
}

export function useBackendReady() {
  const [checking, setChecking] = useState(false);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  async function ready() {
    if (!window.location.hostname.endsWith(".netlify.app")) return true;
    controller.current?.abort();
    const current = new AbortController();
    controller.current = current;
    setChecking(true);
    try {
      await waitForBackend(current.signal);
      return !current.signal.aborted;
    } catch {
      return false;
    } finally {
      setChecking(false);
    }
  }
  return { checking, ready };
}

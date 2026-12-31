import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { useBackendReady } from "./api/readiness";
import Art from "./components/Art";
import { ArrowRight, Eye, EyeOff } from "lucide-react";

export default function Recovery({ reset = false }: { reset?: boolean }) {
  const { checking, ready } = useBackendReady();
  const [token, clear] = useState(
    () => new URLSearchParams(window.location.hash.slice(1)).get("token") ?? "",
  );
  const [error, report] = useState("");
  const [busy, wait] = useState(false);
  const [done, finish] = useState(false);
  const [show, toggle] = useState(false);
  const [invalid, expire] = useState(
    reset && !/^[a-zA-Z0-9_-]{43}$/.test(token),
  );
  useEffect(() => {
    if (!reset) return;
    function readLink() {
      if (!window.location.hash) return;
      const next =
        new URLSearchParams(window.location.hash.slice(1)).get("token") ?? "";
      clear(next);
      expire(!/^[a-zA-Z0-9_-]{43}$/.test(next));
      report("");
      finish(false);
      toggle(false);
      window.history.replaceState(
        window.history.state,
        "",
        window.location.pathname,
      );
    }
    readLink();
    window.addEventListener("hashchange", readLink);
    return () => window.removeEventListener("hashchange", readLink);
  }, [reset]);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy || done || invalid) return;
    const form = e.currentTarget;
    const fields = new FormData(form);
    const password = String(fields.get("password") ?? "");
    const email = String(fields.get("email") ?? "").trim();
    if (reset) {
      if (
        !password.trim() ||
        password.length < 8 ||
        new TextEncoder().encode(password).length > 72
      )
        return report("Use at least 8 characters and no more than 72 bytes.");
      if (fields.get("confirm") !== password)
        return report("Passwords do not match.");
    }
    report("");
    wait(true);
    try {
      if (!(await ready()))
        return report(
          "The server is still unavailable. Please try again in a minute.",
        );
      await axios.post(
        "/api/v1/auth/" + (reset ? "reset-password" : "forgot-password"),
        reset ? { token, password } : { email },
        { timeout: 25000 },
      );
      form.reset();
      clear("");
      finish(true);
    } catch (e) {
      const status = axios.isAxiosError(e) ? e.response?.status : 0;
      if (reset && status === 400) {
        expire(true);
        clear("");
      } else
        report(
          status === 429
            ? "Too many requests. Try again in a minute."
            : status === 503
              ? "Email recovery is unavailable. Contact the platform administrator."
              : "Unable to complete the request. Please try again.",
        );
    } finally {
      wait(false);
    }
  }
  return (
    <main className="split">
      <form key={token} onSubmit={submit}>
        <small>ACCOUNT RECOVERY</small>
        <h1>
          {done
            ? reset
              ? "Password updated"
              : "Check your email"
            : invalid
              ? "Link unavailable"
              : reset
                ? "Set a new password"
                : "Forgot password?"}
        </h1>
        {done ? (
          <p role="status">
            {reset
              ? "Your previous sessions have ended. Sign in with your new password."
              : "If an active account matches your email, you will receive a link valid for 15 minutes. Check your spam folder too."}
          </p>
        ) : invalid ? (
          <>
            <p role="alert">This link is missing, expired or already used.</p>
            <Link to="/forgot-password">Request a new link</Link>
          </>
        ) : (
          <>
            {reset ? (
              <>
                <p>Use at least 8 characters.</p>
                <div className="authPassword">
                  <label htmlFor="new-password">New password</label>
                  <span className="relative block">
                    <input
                      id="new-password"
                      type={show ? "text" : "password"}
                      name="password"
                      autoComplete="new-password"
                      required
                      minLength={8}
                      maxLength={72}
                    />
                    <button
                      className="absolute right-3 top-3"
                      type="button"
                      aria-label={show ? "Hide passwords" : "Show passwords"}
                      onClick={() => toggle(!show)}
                    >
                      {show ? <EyeOff /> : <Eye />}
                    </button>
                  </span>
                </div>
                <label>
                  Confirm password
                  <input
                    type={show ? "text" : "password"}
                    name="confirm"
                    autoComplete="new-password"
                    required
                    maxLength={72}
                  />
                </label>
              </>
            ) : (
              <>
                <p>Enter the email address you use to sign in to Pathwise.</p>
                <label>
                  Email address
                  <input
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    maxLength={254}
                  />
                </label>
              </>
            )}
            {error && <em role="alert">{error}</em>}
            <button className="primary w-full justify-center" disabled={busy}>
              {busy
                ? checking
                  ? "Waiting for server..."
                  : "Please wait..."
                : reset
                  ? "Update password"
                  : "Send reset link"}
              <ArrowRight />
            </button>
          </>
        )}
        <Link to="/login">Back to sign in</Link>
      </form>
      <Art />
    </main>
  );
}

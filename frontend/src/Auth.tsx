import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import { useBackendReady } from "./api/readiness";
import { authenticate } from "./api/client";
import Art from "./components/Art";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { isAxiosError } from "axios";
const schema = z.object({
  name: z.string().trim().min(1, "Enter your name").max(100).optional(),
  email: z.email("Enter a valid email").max(254),
  password: z
    .string()
    .min(8, "Use at least 8 characters")
    .refine(
      (v) => new TextEncoder().encode(v).length <= 72,
      "Use 72 bytes or fewer",
    )
    .refine((v) => !!v.trim(), "Enter a password"),
});
export default function Auth({ signup = false }: { signup?: boolean }) {
  const { checking, ready } = useBackendReady();
  const [show, toggle] = useState(false);
  const [kind, selectKind] = useState("Student");
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema) });
  const submit = handleSubmit(async ({ name, email, password }) => {
    try {
      if (!(await ready())) {
        setError("root", {
          message:
            "The server is still unavailable. Please try again in a minute.",
        });
        return;
      }
      await authenticate(email, password, name);
    } catch (e) {
      const status = isAxiosError(e) ? e.response?.status : 0;
      setError("root", {
        message:
          (isAxiosError(e) && e.code === "ECONNABORTED") ||
          status === 504 ||
          status === 502 ||
          status === 503
            ? "The server took too long to respond. Try again in a minute."
            : status === 409
              ? "Email already registered. Sign in instead."
              : status === 401
                ? "Incorrect email or password."
                : status === 429
                  ? "Too many attempts. Try again in a minute."
                  : "Unable to connect. Please try again.",
      });
    }
  });
  return (
    <main className="split">
      <form onSubmit={submit} noValidate>
        <small>{signup ? "REGISTRATION" : "ACCOUNT ACCESS"}</small>
        <h1>{signup ? "Create your account" : "Welcome back"}</h1>
        {signup && (
          <label>
            Account type
            <select
              className="registrationRole"
              value={kind}
              onChange={(e) => selectKind(e.target.value)}
            >
              <option>Student</option>
              <option>Recruiter</option>
              <option>College</option>
            </select>
          </label>
        )}
        {signup && kind !== "Student" ? (
          <p>
            {kind} accounts are provisioned by an administrator.{" "}
            <Link to="/login">Sign in with your assigned account</Link>
          </p>
        ) : (
          <>
            {signup && (
              <label>
                Full name
                <input
                  autoComplete="name"
                  id="auth-name"
                  aria-invalid={!!errors.name}
                  aria-describedby="error-name"
                  required
                  {...register("name")}
                />
                <em id="error-name" role="alert">
                  {errors.name?.message}
                </em>
              </label>
            )}
            <label>
              Email address
              <input
                type="email"
                autoComplete="email"
                id="auth-email"
                aria-invalid={!!errors.email}
                aria-describedby="error-email"
                required
                {...register("email")}
              />
              <em id="error-email" role="alert">
                {errors.email?.message}
              </em>
            </label>
            <div className="authPassword">
              <label htmlFor="auth-password">Password</label>
              <span className="relative block">
                <input
                  autoComplete={signup ? "new-password" : "current-password"}
                  type={show ? "text" : "password"}
                  id="auth-password"
                  aria-invalid={!!errors.password}
                  aria-describedby="error-password"
                  required
                  {...register("password")}
                />
                <button
                  className="absolute right-3 top-3"
                  type="button"
                  aria-label={show ? "Hide password" : "Show password"}
                  onClick={() => toggle(!show)}
                >
                  {show ? <EyeOff /> : <Eye />}
                </button>
              </span>
              <em id="error-password" role="alert">
                {errors.password?.message}
              </em>
            </div>
            {!signup && <Link to="/forgot-password">Forgot password?</Link>}
            {signup && <p className="text-sm">Use at least 8 characters.</p>}
            {checking && (
              <p role="status">
                The server may take up to two minutes to start. Keep this page
                open.
              </p>
            )}
            <em role="alert">{errors.root?.message}</em>
            <button
              className="primary w-full justify-center"
              disabled={isSubmitting}
            >
              {checking
                ? "Waiting for server..."
                : isSubmitting
                  ? "Please wait..."
                  : signup
                    ? "Create account"
                    : "Sign in"}{" "}
              <ArrowRight />
            </button>
            <p>
              {signup ? "Already registered?" : "New to Pathwise?"}{" "}
              <Link to={signup ? "/login" : "/register"}>
                {signup ? "Sign in" : "Create an account"}
              </Link>
            </p>
          </>
        )}
      </form>
      <Art />
    </main>
  );
}

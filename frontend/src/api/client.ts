import axios from "axios";
import { create } from "zustand";
import { QueryClient } from "@tanstack/react-query";

export const paths = {
  STUDENT: "/student",
  RECRUITER: "/company",
  COLLEGE: "/college",
  ADMIN: "/admin",
};
export type User = {
  id: number;
  name: string;
  email: string;
  role: keyof typeof paths;
};
type Pair = { accessToken: string; refreshToken: string };
export const session = create<{ user: User | null }>(() => ({ user: null }));
export const cache = new QueryClient({
  defaultOptions: { queries: { retry: false } },
});
const raw = axios.create({ baseURL: "/api/v1", timeout: 12000 });
export const api = axios.create({ baseURL: "/api/v1", timeout: 12000 });
let pair: Pair | null = null;
let generation = 0;
let pending: Promise<void> | undefined;

export function logout() {
  generation++;
  pair = null;
  pending = undefined;
  session.setState({ user: null });
  cache.clear();
}

export async function authenticate(
  email: string,
  password: string,
  name?: string,
) {
  const current = ++generation;
  if (name) await raw.post("/auth/register", { email, password, name });
  const response = await raw.post<Pair>("/auth/login", { email, password });
  const { data: user } = await raw.get<User>("/auth/me", {
    headers: { Authorization: "Bearer " + response.data.accessToken },
  });
  if (current === generation) {
    pair = response.data;
    session.setState({ user });
  }
}

api.interceptors.request.use((config) => {
  if (pair) config.headers.Authorization = "Bearer " + pair.accessToken;
  return Object.assign(config, { generation });
});
async function rotate(active: Pair) {
  try {
    const { data } = await raw.post<Pair>("/auth/refresh", {
      refreshToken: active.refreshToken,
    });
    if (pair === active) pair = data;
  } catch (error) {
    if (pair === active) logout();
    throw error;
  }
}
api.interceptors.response.use(undefined, async (error) => {
  const request = error.config;
  if (
    error.response?.status !== 401 ||
    !pair ||
    request.generation !== generation
  )
    throw error;
  if (request.retried) {
    logout();
    throw error;
  }
  request.retried = true;
  // A delayed 401 may arrive after another request has already rotated the pair.
  if (request.headers.Authorization === "Bearer " + pair.accessToken) {
    pending ??= rotate(pair).finally(() => {
      if (request.generation === generation) pending = undefined;
    });
    await pending;
  }
  if (!pair || request.generation !== generation) throw error;
  return api.request(request);
});

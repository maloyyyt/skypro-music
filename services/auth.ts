
import { ApiError, postJson } from "./api";

export type UserType = {
  _id: number;
  email: string;
  username: string;
};

export type TokensType = {
  access: string;
  refresh: string;
};

type SignupResponse = {
  message: string;
  result: UserType;
  success: boolean;
};

type RefreshResponse = {
  access: string;
};

export const AUTH_EXPIRED_EVENT = "auth:expired";

const SESSION_EXPIRED = "Сессия истекла. Войдите в аккаунт снова.";

let refreshPromise: Promise<string> | null = null;

export const registerUser = (
  email: string,
  password: string,
): Promise<SignupResponse> =>
  postJson<SignupResponse>("/user/signup/", {
    email,
    password,
    username: email,
  });

export const loginUser = (
  email: string,
  password: string,
): Promise<UserType> =>
  postJson<UserType>("/user/login/", { email, password });

export const getTokens = (
  email: string,
  password: string,
): Promise<TokensType> =>
  postJson<TokensType>("/user/token/", { email, password });

export const saveAuth = (
  user: UserType,
  tokens: TokensType,
): void => {
  if (typeof window === "undefined") return;

  localStorage.setItem("access", tokens.access);
  localStorage.setItem("refresh", tokens.refresh);
  localStorage.setItem("username", user.username);
};

export const getUsername = (): string => {
  if (typeof window === "undefined") return "";

  return localStorage.getItem("username") ?? "";
};

export const getAccess = (): string => {
  if (typeof window === "undefined") return "";

  return localStorage.getItem("access") ?? "";
};

export const getRefresh = (): string => {
  if (typeof window === "undefined") return "";

  return localStorage.getItem("refresh") ?? "";
};

export const clearAuth = (): void => {
  if (typeof window === "undefined") return;

  localStorage.removeItem("access");
  localStorage.removeItem("refresh");
  localStorage.removeItem("username");
};

const expireSession = (): void => {
  clearAuth();

  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
  }
};

const performRefresh = async (): Promise<string> => {
  const refresh = getRefresh();

  if (!refresh) {
    throw new ApiError(SESSION_EXPIRED, 401);
  }

  try {
    const data = await postJson<RefreshResponse>(
      "/user/token/refresh/",
      { refresh },
    );

    if (!data.access) {
      throw new ApiError(SESSION_EXPIRED, 401);
    }

    localStorage.setItem("access", data.access);

    return data.access;
  } catch (error) {
    if (
      error instanceof ApiError &&
      (error.status === 400 || error.status === 401)
    ) {
      expireSession();
      throw new ApiError(SESSION_EXPIRED, 401);
    }

    throw error;
  }
};

export const refreshAccess = (): Promise<string> => {
  if (typeof window === "undefined") {
    return Promise.reject(new ApiError(SESSION_EXPIRED, 401));
  }

  if (!refreshPromise) {
    refreshPromise = performRefresh().finally(() => {
      refreshPromise = null;
    });
  }

  return refreshPromise;
};

export async function withReAuth<T>(
  action: (access: string) => Promise<T>,
): Promise<T> {
  try {
    return await action(getAccess());
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      const newAccess = await refreshAccess();

      return action(newAccess);
    }

    throw error;
  }
}

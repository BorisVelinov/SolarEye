import axios, {
  AxiosError,
  AxiosHeaders,
  AxiosResponse,
  InternalAxiosRequestConfig,
} from "axios";

const FRONTEND_ONLY_MODE = import.meta.env.VITE_FRONTEND_ONLY_MODE === "true";
const DEBUG_AUTH_BYPASS_MODE =
  import.meta.env.VITE_DEBUG_AUTH_BYPASS === "true";
const USE_MOCK_API = FRONTEND_ONLY_MODE || DEBUG_AUTH_BYPASS_MODE;
const MOCK_USERS_KEY = "mock_users";
const MOCK_ARRAYS_KEY = "mock_arrays";

type MockUser = {
  id: number;
  username: string;
  email: string;
  password: string;
};

type MockArray = {
  id: number;
  userId: number;
  name: string;
  width: number;
  height: number;
  location: string;
  latitude: number;
  longitude: number;
  capacity: number;
  data: string;
};

const api = axios.create({
  baseURL: "http://localhost:8080/api",
});

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T) {
  localStorage.setItem(key, JSON.stringify(value));
}

function ensureMockData() {
  const users = readJson<MockUser[]>(MOCK_USERS_KEY, []);
  if (users.length === 0) {
    writeJson(MOCK_USERS_KEY, [
      {
        id: 1,
        username: "Tester",
        email: "test@example.com",
        password: "TestUser@123",
      },
    ]);
  }

  const arrays = readJson<MockArray[]>(MOCK_ARRAYS_KEY, []);
  if (arrays.length === 0) {
    writeJson(MOCK_ARRAYS_KEY, []);
  }
}

function ensureMockToken() {
  const existingToken = localStorage.getItem("token");
  if (existingToken) return existingToken;

  const users = readJson<MockUser[]>(MOCK_USERS_KEY, []);
  const fallbackUser = users[0];
  if (!fallbackUser) return null;

  const token = `mock-token-${fallbackUser.id}`;
  localStorage.setItem("token", token);
  return token;
}

function getTokenFromConfig(config: InternalAxiosRequestConfig): string | null {
  const authHeader =
    (config.headers as AxiosHeaders)?.get?.("Authorization") ??
    (config.headers as any)?.Authorization;
  if (typeof authHeader !== "string") {
    return null;
  }
  return authHeader.startsWith("Bearer ")
    ? authHeader.slice("Bearer ".length)
    : null;
}

function getMockAuthUser(config: InternalAxiosRequestConfig): MockUser | null {
  const token = getTokenFromConfig(config);
  const users = readJson<MockUser[]>(MOCK_USERS_KEY, []);
  if (!token) {
    return DEBUG_AUTH_BYPASS_MODE ? users[0] ?? null : null;
  }
  const userId = Number(token.replace("mock-token-", ""));
  const matchedUser = users.find((u) => u.id === userId) ?? null;
  if (matchedUser) {
    return matchedUser;
  }
  return DEBUG_AUTH_BYPASS_MODE ? users[0] ?? null : null;
}

function mockError(
  config: InternalAxiosRequestConfig,
  status: number,
  message: string
): never {
  const response: AxiosResponse = {
    data: { message },
    status,
    statusText: message,
    headers: {},
    config,
  };
  throw new AxiosError(message, String(status), config, null, response);
}

function mockResponse<T>(
  config: InternalAxiosRequestConfig,
  data: T,
  status = 200
): AxiosResponse<T> {
  return {
    data,
    status,
    statusText: "OK",
    headers: {},
    config,
  };
}

const mockAdapter = async (config: InternalAxiosRequestConfig) => {
  const method = (config.method ?? "get").toLowerCase();
  const rawUrl = config.url ?? "/";
  const normalizedUrl = rawUrl.replace(/^https?:\/\/[^/]+/i, "");
  let path = normalizedUrl.startsWith("/api/")
    ? normalizedUrl.slice(4)
    : normalizedUrl;
  if (!path.startsWith("/")) {
    path = `/${path}`;
  }
  const body =
    typeof config.data === "string" ? JSON.parse(config.data) : config.data;

  const users = readJson<MockUser[]>(MOCK_USERS_KEY, []);
  const arrays = readJson<MockArray[]>(MOCK_ARRAYS_KEY, []);

  if (method === "post" && path === "/auth/login") {
    const user = users.find((u) => u.email === body?.email);
    if (!user || user.password !== body?.password) {
      mockError(config, 401, "Incorrect email or password");
    }
    return mockResponse(config, {
      user: { id: user.id, username: user.username, email: user.email },
      accessToken: `mock-token-${user.id}`,
      refreshToken: `mock-refresh-${user.id}`,
    });
  }

  if (method === "post" && path === "/auth/register") {
    if (users.some((u) => u.email === body?.email)) {
      mockError(config, 400, "Email already taken");
    }
    const newUser: MockUser = {
      id: Math.max(0, ...users.map((u) => u.id)) + 1,
      username: body?.username ?? "user",
      email: body?.email ?? "",
      password: body?.password ?? "",
    };
    const updatedUsers = [...users, newUser];
    writeJson(MOCK_USERS_KEY, updatedUsers);
    return mockResponse(config, {
      user: { id: newUser.id, username: newUser.username, email: newUser.email },
      accessToken: `mock-token-${newUser.id}`,
      refreshToken: `mock-refresh-${newUser.id}`,
    });
  }

  if (method === "get" && path === "/auth/me") {
    const user = getMockAuthUser(config);
    if (!user) {
      mockError(config, 401, "Unauthorized");
    }
    return mockResponse(config, {
      id: user.id,
      username: user.username,
      email: user.email,
    });
  }

  if (method === "get" && path === "/arrays") {
    const user = getMockAuthUser(config);
    if (!user) {
      mockError(config, 401, "Unauthorized");
    }
    return mockResponse(
      config,
      arrays.filter((array) => array.userId === user.id)
    );
  }

  if (method === "post" && path === "/arrays") {
    const user = getMockAuthUser(config);
    if (!user) {
      mockError(config, 401, "Unauthorized");
    }
    const newArray: MockArray = {
      id: Math.max(0, ...arrays.map((a) => a.id)) + 1,
      userId: user.id,
      name: body?.name ?? "Untitled array",
      width: Number(body?.width ?? 0),
      height: Number(body?.height ?? 0),
      location: body?.location ?? "",
      latitude: Number(body?.latitude ?? 0),
      longitude: Number(body?.longitude ?? 0),
      capacity: Number(body?.capacity ?? 0),
      data: body?.data ?? "",
    };
    writeJson(MOCK_ARRAYS_KEY, [...arrays, newArray]);
    return mockResponse(config, newArray, 201);
  }

  if (method === "get" && path.startsWith("/arrays/")) {
    const id = Number(path.replace("/arrays/", ""));
    const array = arrays.find((a) => a.id === id);
    if (!array) {
      mockError(config, 404, "Array not found");
    }
    return mockResponse(config, array);
  }

  if (method === "put" && path.startsWith("/arrays/")) {
    const user = getMockAuthUser(config);
    if (!user) {
      mockError(config, 401, "Unauthorized");
    }
    const id = Number(path.replace("/arrays/", ""));
    const index = arrays.findIndex((a) => a.id === id && a.userId === user.id);
    if (index < 0) {
      mockError(config, 404, "Array not found");
    }
    const updated = { ...arrays[index], ...body };
    const nextArrays = [...arrays];
    nextArrays[index] = updated;
    writeJson(MOCK_ARRAYS_KEY, nextArrays);
    return mockResponse(config, updated);
  }

  if (method === "delete" && path.startsWith("/arrays/")) {
    const user = getMockAuthUser(config);
    if (!user) {
      mockError(config, 401, "Unauthorized");
    }
    const id = Number(path.replace("/arrays/", ""));
    const exists = arrays.some((a) => a.id === id && a.userId === user.id);
    if (!exists) {
      mockError(config, 404, "Array not found");
    }
    writeJson(
      MOCK_ARRAYS_KEY,
      arrays.filter((a) => !(a.id === id && a.userId === user.id))
    );
    return mockResponse(config, { message: "Array deleted" });
  }

  mockError(config, 404, `No mock route for ${method.toUpperCase()} ${path}`);
};

if (USE_MOCK_API) {
  ensureMockData();
  if (DEBUG_AUTH_BYPASS_MODE) {
    ensureMockToken();
  }
  api.defaults.adapter = mockAdapter;
}

api.interceptors.request.use(
  (config) => {
    const token =
      localStorage.getItem("token") ??
      (USE_MOCK_API && DEBUG_AUTH_BYPASS_MODE ? ensureMockToken() : null);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    if (USE_MOCK_API) {
      config.adapter = mockAdapter;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export default api;
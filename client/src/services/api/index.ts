import axios, { AxiosRequestConfig } from "axios";
import { supabase } from "../../lib/supabaseClient";
import { recordFailedApiCall } from "../../lib/supportContext";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5001";

// Request caching system
interface CacheRecord {
  data: unknown;
  timestamp: number;
  promise?: Promise<unknown>;
}

// Cache duration in milliseconds (1 minute)
const CACHE_DURATION = 60 * 1000;

// Request cache for GET requests
const requestCache: Record<string, CacheRecord> = {};

// Generate cache key from request config
const getCacheKey = (config: AxiosRequestConfig): string => {
  // Build full URL with base URL and path
  const fullUrl = config.baseURL ? 
    `${config.baseURL}${config.url}` : 
    config.url;
  
  // Include query parameters from both config.params and URL search params
  const params = config.params || {};
  const urlObj = new URL(fullUrl || '', 'http://localhost'); // Use dummy base for parsing
  
  // Merge URL search params with config params
  const allParams: Record<string, string | number | boolean> = { ...params };
  urlObj.searchParams.forEach((value, key) => {
    allParams[key] = value;
  });
  
  const cacheKey = `${config.method}:${urlObj.pathname}:${JSON.stringify(allParams)}`;
  return cacheKey;
};

// Clear entire request cache
export const clearRequestCache = () => {
  Object.keys(requestCache).forEach((key) => {
    delete requestCache[key];
  });
};

// Clear specific cache entry
export const clearCacheFor = (url: string) => {
  Object.keys(requestCache).forEach((key) => {
    if (key.includes(url)) {
      delete requestCache[key];
    }
  });
};

const api = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Token caching mechanism
let cachedToken: string | null = null;
let tokenExpiryTime: number | null = null;

// The token is kept until a minute before its own end (`expires_at`, seconds since 1970). `expires_in` is the token's
// whole lifetime, not what is left of it: counting from the moment the token was read kept an old token past its end, the
// server refused it as expired and the person was signed out (CanHire, 2026-12-11).
const rememberToken = (session: { access_token: string; expires_at?: number }) => {
  cachedToken = session.access_token;
  tokenExpiryTime = session.expires_at
    ? session.expires_at * 1000 - 60 * 1000
    : Date.now() + 4 * 60 * 1000;
};

// When Supabase refreshes the token by itself (or the person signs out), the cache follows at once
supabase.auth.onAuthStateChange((_event, session) => {
  if (session?.access_token) rememberToken(session);
  else {
    cachedToken = null;
    tokenExpiryTime = null;
  }
});

// Function to get token with caching
const getAuthToken = async () => {
  // If we have a cached token that isn't expired, use it
  const currentTime = Date.now();
  if (cachedToken && tokenExpiryTime && currentTime < tokenExpiryTime) {
    return cachedToken;
  }

  // Otherwise fetch a new token
  const { data } = await supabase.auth.getSession();

  if (data.session?.access_token) {
    rememberToken(data.session);
    return cachedToken;
  }

  // No token available
  cachedToken = null;
  tokenExpiryTime = null;
  return null;
};

// Clear token cache on logout
export const clearTokenCache = () => {
  cachedToken = null;
  tokenExpiryTime = null;
  clearRequestCache(); // Also clear request cache on logout
};

// Request interceptor
api.interceptors.request.use(
  async (config) => {
    // Add auth token
    const token = await getAuthToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // Implement request deduplication for GET requests
    if (config.method?.toLowerCase() === "get") {
      const cacheKey = getCacheKey(config);
      const currentTime = Date.now();
      const cachedResponse = requestCache[cacheKey];

      // If we have a valid cached response, use it
      if (
        cachedResponse &&
        currentTime - cachedResponse.timestamp < CACHE_DURATION
      ) {
        // If there's an in-flight request, wait for it and return its result
        if (cachedResponse.promise) {
          return {
            ...config,
            adapter: async () => {
              try {
                // Wait for the in-flight request to complete
                await cachedResponse.promise;

                // Get the cached data (should be populated now)
                const updatedCache = requestCache[cacheKey];
                if (updatedCache && updatedCache.data) {
                  return Promise.resolve({
                    data: updatedCache.data,
                    status: 200,
                    statusText: "OK",
                    headers: {},
                    config,
                    request: {},
                  });
                }

                // Fallback: make the actual request if cache is somehow empty
                delete config.adapter;
                const response = await axios(config);
                return response;
              } catch (error) {
                // If the in-flight request failed, make a new request
                delete config.adapter;
                const response = await axios(config);
                return response;
              }
            },
          };
        }

        // For completed requests, return the cached data
        return {
          ...config,
          adapter: () => {
            return Promise.resolve({
              data: cachedResponse.data,
              status: 200,
              statusText: "OK",
              headers: {},
              config,
              request: {},
            });
          },
        };
      }

      // Track this as an in-flight request
      const requestPromise = Promise.resolve(); // Placeholder promise
      requestCache[cacheKey] = {
        data: null,
        timestamp: currentTime,
        promise: requestPromise,
      };
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// The public sign-in and phone-code calls answer 401/403 for a wrong password or code. The screen shows that
// error (services/api/authErrors.ts); signing the person out and reloading /login would empty the form.
const PUBLIC_SIGN_IN_PATHS = [
  "/api/auth/login",
  "/api/auth/validate-credentials",
  "/api/auth/complete-2fa",
  "/api/auth/send-verification",
  "/api/auth/send-sign-in-code",
  "/api/auth/verify-otp",
];
const isPublicSignInCall = (url?: string) =>
  PUBLIC_SIGN_IN_PATHS.includes((url || "").split("?")[0].split("#")[0]);

// Response interceptor
api.interceptors.response.use(
  (response) => {
    // Cache successful GET responses
    if (response.config.method?.toLowerCase() === "get") {
      const cacheKey = getCacheKey(response.config);
      requestCache[cacheKey] = {
        data: response.data,
        timestamp: Date.now(),
        promise: undefined, // Clear promise as request is complete
      };
    }
    return response;
  },
  async (error) => {
    if (error?.config) {
      const rawUrl = error.config.url || "";
      const path = rawUrl.split("?")[0].split("#")[0];
      recordFailedApiCall({
        method: (error.config.method || "GET").toUpperCase(),
        path,
        status: error.response?.status || 0,
        time: new Date().toISOString(),
      });
    }

    // Only a bad session signs the person out: a 401, or the 403 for a bad token. Any other 403 is a refusal for a role
    // or an owner: the session is good and the screen shows the error (inbox 149).
    const expiredToken =
      error.response?.status === 403 &&
      error.response.data?.error === "Invalid or expired token";
    // A password-reset link signs staff in without the phone code, so the server refuses that session. On the reset
    // page that is expected: the new password goes straight to Supabase, then the person signs in with the code (inbox 155).
    const resettingPassword =
      error.response?.data?.code === "TWO_FACTOR_REQUIRED" &&
      window.location.pathname === "/reset-password";
    if (
      (error.response?.status === 401 || expiredToken) &&
      !isPublicSignInCall(error.config?.url) &&
      !resettingPassword
    ) {
      // An expired token is renewed once and the request sent again; the person is signed out only when that fails
      const config = error.config as (AxiosRequestConfig & { _retriedAfterRefresh?: boolean }) | undefined;
      if (expiredToken && config && !config._retriedAfterRefresh) {
        const { data, error: refreshError } = await supabase.auth.refreshSession();
        if (!refreshError && data.session?.access_token) {
          rememberToken(data.session);
          config._retriedAfterRefresh = true;
          if (config.method?.toLowerCase() === "get") delete requestCache[getCacheKey(config)];
          return api(config);
        }
      }
      // Sign out on this device only: a global sign-out also ended the person's sessions on every other device
      await supabase.auth.signOut({ scope: "local" });
      clearTokenCache();
      localStorage.removeItem('supabase.auth.token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Helper to handle common response patterns
export const handleResponse = async (response: Response) => {
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const errorMessage = errorData.error || `API error: ${response.status}`;
    throw new Error(errorMessage);
  }
  return response.json();
};

export { api, API_URL, getAuthToken };

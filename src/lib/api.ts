const ACCESS_TOKEN_KEY = 'adminAccessToken';
const REFRESH_TOKEN_KEY = 'adminRefreshToken';

const logout = () => {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem('adminUser');
    window.location.href = '/login';
};

// One refresh at a time: requests failing together all wait for the same new token.
let refreshing: Promise<string | null> | null = null;

// A new access token from the refresh token, or null if the session can't be renewed.
const refreshAccessToken = (): Promise<string | null> => {
    if (!refreshing) {
        refreshing = (async () => {
            const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
            if (!refreshToken) return null;
            try {
                const res = await fetch('/api/refresh', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ token: refreshToken }),
                });
                if (!res.ok) return null;
                const data = await res.json();
                if (!data.accessToken) return null;
                localStorage.setItem(ACCESS_TOKEN_KEY, data.accessToken);
                return data.accessToken as string;
            } catch {
                return null;
            }
        })().finally(() => {
            refreshing = null;
        });
    }
    return refreshing;
};

// Only the API's token check means the session is over: 401 "No token provided" / 403 "Invalid token"
// (an expired access token). Other 401/403s, e.g. "Requires admin privileges", are real answers.
const isTokenError = async (response: Response) => {
    if (response.status !== 401 && response.status !== 403) return false;
    const text = await response.clone().text().catch(() => '');
    return text.toLowerCase().includes('token');
};

const send = (input: RequestInfo | URL, init: RequestInit | undefined, token: string | null) => {
    const headers = new Headers(init?.headers);
    if (token) headers.set('Authorization', `Bearer ${token}`);
    return fetch(input, { ...init, headers });
};

// fetch with the admin's access token. When it has expired, gets a new one with the refresh token and
// tries once more; if the session can't be renewed (refresh token expired too), logs out.
export async function fetchWithAuth(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
    if (typeof window === 'undefined') return fetch(input, init);

    const response = await send(input, init, localStorage.getItem(ACCESS_TOKEN_KEY));
    if (!(await isTokenError(response))) return response;

    const newToken = await refreshAccessToken();
    if (!newToken) {
        logout();
        return response;
    }

    const retried = await send(input, init, newToken);
    if (await isTokenError(retried)) logout();
    return retried;
}

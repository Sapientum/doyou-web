import { forwardToBackend } from '@/lib/backend';

// Body: { token: <refresh token> } → { accessToken }. 401/403 when the refresh token is missing, unknown or expired.
export async function POST(request: Request) {
    return forwardToBackend(request, '/api/refresh', 'Failed to refresh token');
}

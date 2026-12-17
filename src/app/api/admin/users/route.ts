import { forwardToBackend } from '@/lib/backend';

// ?q=<text> · ?status=all | active | suspended · ?limit=1–100
export async function GET(request: Request) {
    const params = new URL(request.url).searchParams;
    const query = new URLSearchParams();
    for (const key of ['q', 'status', 'limit']) {
        const value = params.get(key);
        if (value) query.set(key, value);
    }
    return forwardToBackend(request, `/api/admin/users?${query.toString()}`, 'Failed to search users');
}

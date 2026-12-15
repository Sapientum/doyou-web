import { NextResponse } from 'next/server';

export const BACKEND_URL = 'https://doyou-e5p3.onrender.com';

// Forwards a request to the DoYou API with the caller's Authorization header and body, and passes the
// answer back. Errors keep the API's status, with its message in { error }.
export async function forwardToBackend(request: Request, path: string, fallbackError: string): Promise<NextResponse> {
    try {
        const authHeader = request.headers.get('Authorization');
        const hasBody = request.method !== 'GET' && request.method !== 'HEAD';
        const response = await fetch(`${BACKEND_URL}${path}`, {
            method: request.method,
            headers: {
                'Content-Type': 'application/json',
                ...(authHeader ? { Authorization: authHeader } : {}),
            },
            body: hasBody ? await request.text() : undefined,
            cache: 'no-store',
        });

        if (response.status === 204) {
            return new NextResponse(null, { status: 204 });
        }

        // Some API answers are plain text (e.g. "Forbidden" from /api/refresh).
        const text = await response.text();
        let data: Record<string, unknown> = {};
        try {
            data = text ? JSON.parse(text) : {};
        } catch {
            data = { error: text };
        }

        if (!response.ok) {
            return NextResponse.json({ error: data.error || data.message || fallbackError }, { status: response.status });
        }
        return NextResponse.json(data);
    } catch (error) {
        console.error(`${fallbackError}:`, error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

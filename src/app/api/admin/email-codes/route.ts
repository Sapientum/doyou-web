import { NextResponse } from 'next/server';

const EMAIL_CODES_URL = 'https://doyou-e5p3.onrender.com/api/admin/email-codes';

export async function GET(request: Request) {
    try {
        const requestUrl = new URL(request.url);
        const email = requestUrl.searchParams.get('email')?.trim();
        if (!email) {
            return NextResponse.json({ error: 'Email is required' }, { status: 400 });
        }

        const authHeader = request.headers.get('Authorization');
        const url = new URL(EMAIL_CODES_URL);
        url.searchParams.set('email', email);
        const response = await fetch(url, {
            headers: {
                ...(authHeader ? { Authorization: authHeader } : {}),
            },
            cache: 'no-store',
        });
        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            return NextResponse.json(
                { error: data.error || data.message || 'Failed to fetch email codes' },
                { status: response.status }
            );
        }

        return NextResponse.json(data);
    } catch (error) {
        console.error('Fetch email codes error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

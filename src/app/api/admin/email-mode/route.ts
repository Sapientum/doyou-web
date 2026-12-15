import { NextResponse } from 'next/server';

const EMAIL_MODE_URL = 'https://doyou-e5p3.onrender.com/api/admin/email-mode';

export async function GET(request: Request) {
    try {
        const authHeader = request.headers.get('Authorization');
        const response = await fetch(EMAIL_MODE_URL, {
            headers: {
                ...(authHeader ? { Authorization: authHeader } : {}),
            },
            cache: 'no-store',
        });
        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            return NextResponse.json(
                { error: data.error || data.message || 'Failed to fetch email mode' },
                { status: response.status }
            );
        }

        return NextResponse.json(data);
    } catch (error) {
        console.error('Fetch email mode error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

export async function PUT(request: Request) {
    try {
        const authHeader = request.headers.get('Authorization');
        const body = await request.json();
        const response = await fetch(EMAIL_MODE_URL, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                ...(authHeader ? { Authorization: authHeader } : {}),
            },
            body: JSON.stringify(body),
        });
        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            return NextResponse.json(
                { error: data.error || data.message || 'Failed to update email mode' },
                { status: response.status }
            );
        }

        return NextResponse.json(data);
    } catch (error) {
        console.error('Update email mode error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

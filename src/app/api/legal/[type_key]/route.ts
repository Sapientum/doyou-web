import { NextResponse } from 'next/server';

export async function GET(
    request: Request,
    { params }: { params: Promise<{ type_key: string }> }
) {
    try {
        const { type_key } = await params;
        const response = await fetch(`https://doyou-e5p3.onrender.com/api/legal/${type_key}`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
            },
            cache: 'no-store'
        });

        let data;
        const text = await response.text();
        try {
            data = JSON.parse(text);
        } catch (e) {
            data = { error: text.slice(0, 100) + '...' }; // Fallback for HTML
        }

        if (!response.ok) {
            return NextResponse.json(
                { error: data.error || data.message || 'Failed to fetch document' },
                { status: response.status }
            );
        }

        // Forward external caching headers if available, or set our own
        const cacheControl = response.headers.get('Cache-Control');

        return NextResponse.json(data, {
            headers: cacheControl ? { 'Cache-Control': cacheControl } : {}
        });
    } catch (error) {
        console.error('Fetch legal document error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}

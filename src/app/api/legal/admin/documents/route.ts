import { NextResponse } from 'next/server';

export async function GET(request: Request) {
    try {
        const authHeader = request.headers.get('Authorization');

        const response = await fetch('https://doyou-e5p3.onrender.com/api/legal/admin/documents', {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                ...(authHeader ? { 'Authorization': authHeader } : {}),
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
                { error: data.error || data.message || 'Failed to fetch legal documents' },
                { status: response.status }
            );
        }

        return NextResponse.json(data);
    } catch (error) {
        console.error('Fetch legal documents error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}

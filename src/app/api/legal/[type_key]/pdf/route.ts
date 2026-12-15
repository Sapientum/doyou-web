import { NextResponse } from 'next/server';

export async function GET(
    request: Request,
    { params }: { params: Promise<{ type_key: string }> }
) {
    try {
        const { type_key } = await params;
        const response = await fetch(`https://doyou-e5p3.onrender.com/api/legal/${type_key}/pdf`, {
            method: 'GET',
            cache: 'no-store'
        });

        if (!response.ok) {
            let errorMessage = 'Failed to fetch PDF';
            try {
                const data = await response.json();
                errorMessage = data.error || data.message || errorMessage;
            } catch (e) {
                // Ignore json parsing error if response isn't JSON
            }
            return NextResponse.json(
                { error: errorMessage },
                { status: response.status }
            );
        }

        const arrayBuffer = await response.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);

        const headers = new Headers();
        headers.set('Content-Type', 'application/pdf');

        const contentDisposition = response.headers.get('Content-Disposition');
        if (contentDisposition) {
            headers.set('Content-Disposition', contentDisposition);
        } else {
            headers.set('Content-Disposition', `attachment; filename=${type_key}.pdf`);
        }

        const cacheControl = response.headers.get('Cache-Control');
        if (cacheControl) {
            headers.set('Cache-Control', cacheControl);
        }

        return new NextResponse(buffer, {
            status: 200,
            headers,
        });
    } catch (error) {
        console.error('Fetch legal document PDF error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}

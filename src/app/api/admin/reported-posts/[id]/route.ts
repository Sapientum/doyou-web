import { forwardToBackend } from '@/lib/backend';

type Params = { params: Promise<{ id: string }> };

// Every report of one post.
export async function GET(request: Request, { params }: Params) {
    const { id } = await params;
    return forwardToBackend(request, `/api/admin/reported-posts/${encodeURIComponent(id)}`, 'Failed to fetch reports');
}

// Body: { status: 'dismissed' | 'actioned' } — closes the post's open reports.
export async function PUT(request: Request, { params }: Params) {
    const { id } = await params;
    return forwardToBackend(request, `/api/admin/reported-posts/${encodeURIComponent(id)}`, 'Failed to update reports');
}

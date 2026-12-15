import { forwardToBackend } from '@/lib/backend';

type Params = { params: Promise<{ id: string }> };

// Undo a take-down: the post shows in the app again.
export async function POST(request: Request, { params }: Params) {
    const { id } = await params;
    return forwardToBackend(request, `/api/admin/posts/${encodeURIComponent(id)}/restore`, 'Failed to restore post');
}

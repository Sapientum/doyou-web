import { forwardToBackend } from '@/lib/backend';

type Params = { params: Promise<{ id: string }> };

// Body: { suspended: true | false }
export async function PUT(request: Request, { params }: Params) {
    const { id } = await params;
    return forwardToBackend(request, `/api/admin/users/${encodeURIComponent(id)}/suspension`, 'Failed to update user');
}

import { forwardToBackend } from '@/lib/backend';

// ?status=open (default) | dismissed | actioned | all
export async function GET(request: Request) {
    const status = new URL(request.url).searchParams.get('status') || 'open';
    return forwardToBackend(request, `/api/admin/reported-posts?status=${encodeURIComponent(status)}`, 'Failed to fetch reported posts');
}

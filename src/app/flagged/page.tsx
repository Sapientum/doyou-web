"use client";

import React, { useCallback, useEffect, useState } from 'react';
import { Sidebar } from '@/components/Sidebar';
import { DataTable } from '@/components/DataTable';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { ReportedPostDetail } from '@/components/ReportedPostDetail';
import { fetchWithAuth } from '@/lib/api';
import { CASE_STATUS_LABELS, CaseStatus, formatDateTime, ReasonLabels, ReportedPost, ReportStatus, STATUS_LABELS } from '@/lib/reports';

// The post's moderation case, as the author sees it in the app.
const CASE_CHIP: Record<CaseStatus, string> = {
    reported: 'bg-[var(--color-warning)] text-[var(--color-warning-foreground)]',
    under_review: 'bg-[var(--color-warning)] text-[var(--color-warning-foreground)]',
    restored: 'bg-[var(--color-success)] text-[var(--color-success-foreground)]',
    removed: 'bg-[var(--color-error)] text-[var(--color-error-foreground)]',
};

type StatusFilter = ReportStatus | 'all';
const FILTERS: StatusFilter[] = ['open', 'dismissed', 'actioned', 'all'];

// Posts reported in the app (Report this post), most-reported first. Review opens the post and its reports.
export default function FlaggedContentPage() {
    const [filter, setFilter] = useState<StatusFilter>('open');
    const [posts, setPosts] = useState<ReportedPost[]>([]);
    const [reasonLabels, setReasonLabels] = useState<ReasonLabels>({});
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [selectedPostId, setSelectedPostId] = useState<number | null>(null);

    const fetchReportedPosts = useCallback(async () => {
        setIsLoading(true);
        setError(null);
        try {
            const res = await fetchWithAuth(`/api/admin/reported-posts?status=${filter}`);
            const data = await res.json().catch(() => ({}));
            if (res.ok) {
                setPosts(data.posts || []);
                setReasonLabels(data.reasons || {});
            } else {
                setError(data.error || 'Failed to load reported posts');
            }
        } catch {
            setError('Failed to load reported posts');
        } finally {
            setIsLoading(false);
        }
    }, [filter]);

    useEffect(() => {
        fetchReportedPosts();
    }, [fetchReportedPosts]);

    const selectedPost = posts.find(p => p.post_id === selectedPostId);

    const columns = [
        { header: 'Post', accessor: 'post' },
        { header: 'Passion', accessor: 'passion', width: 'w-[140px]' },
        { header: 'Reasons', accessor: 'reasons' },
        { header: 'Reports', accessor: 'count', width: 'w-[90px]' },
        { header: 'Last reported', accessor: 'last', width: 'w-[190px]' },
        { header: 'Actions', accessor: 'actions', width: 'w-[120px]' },
    ];

    const tableData = posts.map(post => ({
        post: (
            <button onClick={() => setSelectedPostId(post.post_id)} className="text-left w-full hover:underline focus:outline-none truncate">
                <span className="font-[600] text-[var(--foreground)]">{post.title || 'Untitled post'}</span>
                <span className="text-[var(--muted-foreground)]"> · {post.author_username}</span>
                {post.case_status && (
                    <span className={`ml-[8px] text-[11px] font-[700] uppercase tracking-[0.08em] px-[8px] py-[2px] rounded-full ${CASE_CHIP[post.case_status]}`}>
                        {CASE_STATUS_LABELS[post.case_status]}
                    </span>
                )}
            </button>
        ),
        passion: post.hobby_name || '—',
        reasons: Object.entries(post.reasons || {})
            .sort(([, a], [, b]) => b - a)
            .map(([reason, n]) => `${reasonLabels[reason] || reason} (${n})`)
            .join(' · '),
        count: (
            <span className="text-[12px] px-[8px] py-[2px] rounded-full bg-[var(--primary)] text-[var(--primary-foreground)]">{post.report_count}</span>
        ),
        last: formatDateTime(post.last_reported_at),
        actions: (
            <button
                onClick={() => setSelectedPostId(post.post_id)}
                className="h-[40px] px-[16px] py-[10px] rounded-full bg-[var(--background)] border border-[var(--border)] shadow-[0px_1px_1.75px_0px_#0000000d] cursor-pointer flex items-center justify-center gap-[6px]"
            >
                <span className="text-[14px] font-[500] font-primary text-[var(--foreground)] text-center leading-[1.428]">Review</span>
            </button>
        ),
    }));

    return (
        <ProtectedRoute>
            <div className="flex w-full h-full bg-[var(--background)] overflow-hidden">
                <Sidebar activeTab="flagged" />

                <main className="flex-1 h-full flex flex-col p-[32px] gap-[24px] overflow-auto">
                    {selectedPost ? (
                        <ReportedPostDetail
                            post={selectedPost}
                            reasonLabels={reasonLabels}
                            onBack={() => setSelectedPostId(null)}
                            onResolved={() => {
                                setSelectedPostId(null);
                                fetchReportedPosts();
                            }}
                        />
                    ) : (
                        <>
                            <h1 className="text-[32px] font-[600] text-[var(--foreground)] font-primary">Flagged Content</h1>

                            <div className="flex gap-[8px]">
                                {FILTERS.map(f => (
                                    <button
                                        key={f}
                                        onClick={() => setFilter(f)}
                                        className={`h-[36px] px-[16px] rounded-full text-[14px] font-[700] font-primary cursor-pointer transition-colors ${filter === f ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'bg-[var(--muted)] text-[var(--foreground)] hover:brightness-95'}`}
                                    >
                                        {f === 'all' ? 'All' : STATUS_LABELS[f]}
                                    </button>
                                ))}
                            </div>

                            {error && <span className="text-[14px] text-[var(--destructive)] font-primary">{error}</span>}

                            {isLoading ? (
                                <div className="w-8 h-8 border-4 border-[var(--primary)]/30 border-t-[var(--primary)] rounded-full animate-spin" />
                            ) : posts.length === 0 && !error ? (
                                <span className="text-[14px] text-[var(--muted-foreground)] font-primary">
                                    {filter === 'open' ? 'No open reports.' : 'Nothing here.'}
                                </span>
                            ) : (
                                <DataTable columns={columns} data={tableData} />
                            )}
                        </>
                    )}
                </main>
            </div>
        </ProtectedRoute>
    );
}

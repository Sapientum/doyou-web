"use client";

import React, { useEffect, useState } from 'react';
import { fetchWithAuth } from '@/lib/api';
import { formatDateTime, PostReport, ReasonLabels, ReportedPost, STATUS_LABELS } from '@/lib/reports';

interface ReportedPostDetailProps {
    post: ReportedPost;
    reasonLabels: ReasonLabels;
    onBack: () => void;
    // After the reports were dismissed, the post taken down, or restored.
    onResolved: () => void;
}

const buttonClass =
    'flex items-center justify-center h-[40px] px-[16px] py-[10px] rounded-full border border-[var(--border)] bg-[var(--background)] cursor-pointer disabled:opacity-50 disabled:cursor-default';
const buttonTextClass = 'text-[14px] font-[500] text-[var(--foreground)] font-primary leading-[1.428]';
const dangerButtonClass =
    'flex items-center justify-center h-[40px] px-[16px] py-[10px] rounded-full bg-[var(--clay)] cursor-pointer hover:brightness-110 transition disabled:opacity-50 disabled:cursor-default';
const dangerButtonTextClass = 'text-[14px] font-[600] text-white font-primary leading-[1.428]';

// Where the post stands in the app, and who decided.
const ModerationBanner = ({ post }: { post: ReportedPost }) => {
    const base = 'mt-[8px] px-[16px] py-[12px] rounded-[12px] border text-[14px] font-secondary';
    if (post.moderation_status === 'suspended') {
        return (
            <div className={`${base} bg-[var(--color-warning)] border-[var(--color-warning-foreground)]/25 text-[var(--color-warning-foreground)]`}>
                Suspended {formatDateTime(post.suspended_at)}: hidden from others while it&apos;s reviewed. The author can still see it.
            </div>
        );
    }
    if (post.moderation_status === 'removed') {
        return (
            <div className={`${base} bg-[var(--color-error)] border-[var(--color-error-foreground)]/25 text-[var(--color-error-foreground)]`}>
                Removed {formatDateTime(post.decided_at)}
                {post.decided_by_username ? ` by ${post.decided_by_username}` : ''}. Hidden from everyone in the app.
            </div>
        );
    }
    if (post.case_status === 'restored') {
        return (
            <div className={`${base} bg-[var(--color-success)] border-[var(--color-success-foreground)]/25 text-[var(--color-success-foreground)]`}>
                Restored {formatDateTime(post.decided_at)}
                {post.decided_by_username ? ` by ${post.decided_by_username}` : ''}. Visible in the app.
            </div>
        );
    }
    return null;
};

// One reported post: its entries (to judge it), every report of it, and the decision. The first report
// suspended the post (case: Reported); opening it here moves the case to Under review. Restore post dismisses
// the reports and shows it again, Remove post upholds them and hides it for good. Either tells the author
// ("DoYou reviewed your post"). A removed post can be restored.
export const ReportedPostDetail: React.FC<ReportedPostDetailProps> = ({ post, reasonLabels, onBack, onResolved }) => {
    const [reports, setReports] = useState<PostReport[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [saving, setSaving] = useState<'dismissed' | 'actioned' | 'restore' | null>(null);
    const [confirmTakeDown, setConfirmTakeDown] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const load = async () => {
            setIsLoading(true);
            try {
                const res = await fetchWithAuth(`/api/admin/reported-posts/${post.post_id}`);
                const data = await res.json().catch(() => ({}));
                if (res.ok) {
                    setReports(data.reports || []);
                } else {
                    setError(data.error || 'Failed to load the reports');
                }
            } catch {
                setError('Failed to load the reports');
            } finally {
                setIsLoading(false);
            }
        };
        load();
    }, [post.post_id]);

    const openCount = reports.filter(r => r.status === 'open').length;

    const resolve = async (status: 'dismissed' | 'actioned') => {
        setSaving(status);
        setError(null);
        try {
            const res = await fetchWithAuth(`/api/admin/reported-posts/${post.post_id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status }),
            });
            if (res.ok) {
                onResolved();
                return;
            }
            const data = await res.json().catch(() => ({}));
            setError(data.error || 'Failed to update the reports');
        } catch {
            setError('Failed to update the reports');
        } finally {
            setSaving(null);
            setConfirmTakeDown(false);
        }
    };

    const restore = async () => {
        setSaving('restore');
        setError(null);
        try {
            const res = await fetchWithAuth(`/api/admin/posts/${post.post_id}/restore`, { method: 'POST' });
            if (res.ok) {
                onResolved();
                return;
            }
            const data = await res.json().catch(() => ({}));
            setError(data.error || 'Failed to restore the post');
        } catch {
            setError('Failed to restore the post');
        } finally {
            setSaving(null);
        }
    };

    return (
        <div className="w-full flex-1 flex flex-col items-start gap-[24px]">
            <h1 className="text-[32px] font-[600] text-[var(--foreground)] font-primary">Reported Post</h1>

            <div className="w-full rounded-[var(--radius-m)] overflow-hidden border border-[var(--border)] shadow-[var(--shadow-soft)] bg-[var(--card)] flex flex-col">
                {/* Post */}
                <div className="w-full p-[32px] flex flex-col gap-[8px] border-b border-[var(--border)]">
                    <div className="text-[20px] font-[600] text-[var(--foreground)] font-primary">{post.title || 'Untitled post'}</div>
                    <div className="text-[14px] text-[var(--muted-foreground)] font-primary">
                        By {post.author_username} · {post.hobby_name || 'No passion'} · Post #{post.post_id} · Updated {formatDateTime(post.post_updated_at)}
                    </div>
                    <ModerationBanner post={post} />
                </div>

                {/* Entries */}
                <div className="w-full p-[32px] flex gap-[16px] overflow-x-auto border-b border-[var(--border)]">
                    {post.entries.length === 0 && (
                        <span className="text-[14px] text-[var(--muted-foreground)] font-primary">This post has no entries.</span>
                    )}
                    {post.entries.map(entry => {
                        const isVideo = entry.type === 'video';
                        const preview = isVideo ? entry.thumbnail_url : entry.url;
                        return (
                            <div key={entry.entry_id} className="w-[200px] shrink-0 flex flex-col gap-[8px]">
                                <a
                                    href={entry.url || undefined}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="relative block w-[200px] h-[356px] bg-[var(--muted)] border border-[var(--border)] rounded-[16px] overflow-hidden"
                                >
                                    {preview ? (
                                        // eslint-disable-next-line @next/next/no-img-element
                                        <img src={preview} alt={entry.title || ''} className="w-full h-full object-cover" />
                                    ) : (
                                        <span className="absolute inset-0 flex items-center justify-center text-[12px] text-[var(--muted-foreground)]">No preview</span>
                                    )}
                                    {isVideo && (
                                        <span className="absolute top-[8px] left-[8px] text-[12px] px-[8px] py-[2px] rounded-full bg-[var(--background)] text-[var(--foreground)]">Video</span>
                                    )}
                                </a>
                                {entry.title && <div className="text-[14px] font-[600] text-[var(--foreground)] font-primary">{entry.title}</div>}
                                {entry.description && (
                                    <p className="text-[13px] text-[var(--muted-foreground)] font-primary whitespace-pre-wrap">{entry.description}</p>
                                )}
                            </div>
                        );
                    })}
                </div>

                {/* Reports */}
                <div className="w-full p-[32px] flex flex-col gap-[12px] border-b border-[var(--border)]">
                    <div className="text-[16px] font-[600] text-[var(--foreground)] font-primary">Reports</div>
                    {isLoading ? (
                        <span className="text-[14px] text-[var(--muted-foreground)] font-primary">Loading…</span>
                    ) : (
                        <div className="w-full flex flex-col border border-[var(--border)] rounded-[12px] overflow-hidden">
                            {reports.map(report => (
                                <div key={report.report_id} className="w-full flex items-center gap-[12px] px-[12px] py-[10px] border-b border-[var(--border)] last:border-b-0 text-[14px] font-secondary">
                                    <span className="flex-1 text-[var(--foreground)]">{reasonLabels[report.reason] || report.reason}</span>
                                    <span className="w-[160px] text-[var(--muted-foreground)] truncate">{report.reporter_username}</span>
                                    <span className="w-[180px] text-[var(--muted-foreground)]">{formatDateTime(report.created_at)}</span>
                                    <span className="w-[200px] text-[var(--muted-foreground)] truncate">
                                        {STATUS_LABELS[report.status]}
                                        {report.reviewed_by_username ? ` by ${report.reviewed_by_username}` : ''}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                    {error && <span className="text-[14px] text-[var(--destructive)] font-primary">{error}</span>}
                </div>

                {/* Actions */}
                <div className="w-full p-[32px] flex items-center justify-start gap-[8px]">
                    <button onClick={onBack} className={buttonClass}>
                        <span className={buttonTextClass}>Back to List</span>
                    </button>
                    {openCount > 0 && !confirmTakeDown && (
                        <>
                            <button
                                onClick={() => resolve('dismissed')}
                                disabled={saving !== null}
                                className={buttonClass}
                                title={`Nothing wrong: dismiss ${openCount === 1 ? 'the report' : `the ${openCount} reports`} and show the post again`}
                            >
                                <span className={buttonTextClass}>{saving === 'dismissed' ? 'Restoring…' : 'Restore post'}</span>
                            </button>
                            <button
                                onClick={() => setConfirmTakeDown(true)}
                                disabled={saving !== null}
                                className={dangerButtonClass}
                                title="Agree with the reports: hide the post from everyone"
                            >
                                <span className={dangerButtonTextClass}>Remove post</span>
                            </button>
                        </>
                    )}
                    {confirmTakeDown && (
                        <>
                            <span className="text-[14px] text-[var(--foreground)] font-secondary mr-[4px]">
                                Remove this post for everyone, the author included?
                            </span>
                            <button onClick={() => setConfirmTakeDown(false)} disabled={saving !== null} className={buttonClass}>
                                <span className={buttonTextClass}>Cancel</span>
                            </button>
                            <button onClick={() => resolve('actioned')} disabled={saving !== null} className={dangerButtonClass}>
                                <span className={dangerButtonTextClass}>{saving === 'actioned' ? 'Removing…' : 'Yes, remove it'}</span>
                            </button>
                        </>
                    )}
                    {post.moderation_status === 'removed' && openCount === 0 && (
                        <button onClick={restore} disabled={saving !== null} className={buttonClass} title="Show the post in the app again">
                            <span className={buttonTextClass}>{saving === 'restore' ? 'Restoring…' : 'Restore post'}</span>
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};

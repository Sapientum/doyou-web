// Shapes of /api/admin/reported-posts (DoYou API adminRoutes.js).

export type ReportStatus = 'open' | 'dismissed' | 'actioned';

export type CaseStatus = 'reported' | 'under_review' | 'restored' | 'removed';

export const CASE_STATUS_LABELS: Record<CaseStatus, string> = {
    reported: 'Reported',
    under_review: 'Under review',
    restored: 'Restored',
    removed: 'Removed',
};

export interface ReportedPostEntry {
    entry_id: number;
    type: string;
    url: string | null;
    thumbnail_url: string | null;
    title: string | null;
    description: string | null;
}

export interface ReportedPost {
    post_id: number;
    report_count: number;
    last_reported_at: string;
    // reason key → number of reports
    reasons: Record<string, number>;
    title: string | null;
    post_updated_at: string;
    author_id: number;
    author_username: string;
    hobby_id: number | null;
    hobby_name: string | null;
    // null: visible · suspended: hidden from others while under review (the first report does this) ·
    // removed: an admin upheld the reports.
    moderation_status: 'suspended' | 'removed' | null;
    // The post's latest moderation case (null for reports from before suspensions existed):
    // reported (no admin has opened it) → under_review (opened) → restored | removed.
    case_status: CaseStatus | null;
    suspended_at: string | null;
    review_started_at: string | null;
    decided_at: string | null;
    decided_by_username: string | null;
    entries: ReportedPostEntry[];
}

export interface PostReport {
    report_id: number;
    reason: string;
    status: ReportStatus;
    created_at: string;
    reviewed_at: string | null;
    reporter_id: number;
    reporter_username: string;
    reviewed_by: number | null;
    reviewed_by_username: string | null;
}

// reason key → label, as the app shows them. The API sends the same map with every answer.
export type ReasonLabels = Record<string, string>;

export const STATUS_LABELS: Record<ReportStatus, string> = {
    open: 'Open',
    dismissed: 'Dismissed',
    actioned: 'Upheld',
};

export const formatDateTime = (value: string | null) =>
    value ? new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '—';

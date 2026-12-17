"use client";

import React, { useCallback, useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { Sidebar } from '@/components/Sidebar';
import { DataTable } from '@/components/DataTable';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { fetchWithAuth } from '@/lib/api';
import { formatDateTime } from '@/lib/reports';

interface AdminUser {
    user_id: number;
    username: string;
    name: string | null;
    email: string;
    image_url: string | null;
    suspended_at: string | null;
    suspended_by_username: string | null;
    post_count: number;
}

type StatusFilter = 'all' | 'active' | 'suspended';
const FILTERS: { value: StatusFilter; label: string }[] = [
    { value: 'all', label: 'All' },
    { value: 'active', label: 'Active' },
    { value: 'suspended', label: 'Suspended' },
];

const buttonClass =
    'flex items-center justify-center h-[36px] px-[14px] rounded-full border border-[var(--border)] bg-[var(--background)] cursor-pointer text-[14px] font-[500] text-[var(--foreground)] font-primary disabled:opacity-50 disabled:cursor-default';
const dangerButtonClass =
    'flex items-center justify-center h-[36px] px-[14px] rounded-full bg-[var(--clay)] cursor-pointer hover:brightness-110 transition text-[14px] font-[600] text-white font-primary disabled:opacity-50 disabled:cursor-default';

// App users (admins aren't listed): search by username, name or email, and suspend or unsuspend them.
// A suspended user is signed out at once and can't log in until unsuspended; their posts stay.
export default function UsersPage() {
    const [search, setSearch] = useState('');
    const [query, setQuery] = useState('');
    const [filter, setFilter] = useState<StatusFilter>('all');
    const [users, setUsers] = useState<AdminUser[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    // The row asking "Suspend?" and the row being saved.
    const [confirmingId, setConfirmingId] = useState<number | null>(null);
    const [savingId, setSavingId] = useState<number | null>(null);

    // Search as you type, after a short pause.
    useEffect(() => {
        const timer = setTimeout(() => setQuery(search.trim()), 300);
        return () => clearTimeout(timer);
    }, [search]);

    const fetchUsers = useCallback(async () => {
        setIsLoading(true);
        setError(null);
        try {
            const params = new URLSearchParams({ status: filter, limit: '100' });
            if (query) params.set('q', query);
            const res = await fetchWithAuth(`/api/admin/users?${params.toString()}`);
            const data = await res.json().catch(() => ({}));
            if (res.ok) {
                setUsers(data.users || []);
            } else {
                setError(data.error || 'Failed to load users');
            }
        } catch {
            setError('Failed to load users');
        } finally {
            setIsLoading(false);
        }
    }, [query, filter]);

    useEffect(() => {
        fetchUsers();
    }, [fetchUsers]);

    const setSuspended = async (user: AdminUser, suspended: boolean) => {
        setSavingId(user.user_id);
        setError(null);
        try {
            const res = await fetchWithAuth(`/api/admin/users/${user.user_id}/suspension`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ suspended }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                setError(data.error || 'Failed to update user');
                return;
            }
            setConfirmingId(null);
            // Under a status filter the user may no longer belong in the list; reload it.
            if (filter !== 'all') {
                fetchUsers();
            } else {
                const adminUser = JSON.parse(localStorage.getItem('adminUser') || '{}');
                setUsers(list => list.map(u => u.user_id === user.user_id
                    ? { ...u, suspended_at: data.user?.suspended_at ?? null, suspended_by_username: suspended ? (u.suspended_by_username ?? adminUser.username ?? null) : null }
                    : u));
            }
        } catch {
            setError('Failed to update user');
        } finally {
            setSavingId(null);
        }
    };

    const columns = [
        { header: 'User', accessor: 'user' },
        { header: 'Email', accessor: 'email' },
        { header: 'Posts', accessor: 'posts', width: 'w-[80px]' },
        { header: 'Status', accessor: 'status', width: 'w-[240px]' },
        { header: 'Actions', accessor: 'actions', width: 'w-[230px]' },
    ];

    const tableData = users.map(user => {
        const saving = savingId === user.user_id;
        return {
            user: (
                <div className="flex items-center gap-[12px] min-w-0">
                    <div className="w-[32px] h-[32px] rounded-full overflow-hidden bg-[var(--muted)] shrink-0">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {user.image_url && <img src={user.image_url} alt="" className="w-full h-full object-cover" />}
                    </div>
                    <div className="flex flex-col min-w-0">
                        <span className="font-[600] text-[var(--foreground)] truncate">{user.username}</span>
                        {user.name && <span className="text-[12px] text-[var(--muted-foreground)] truncate">{user.name}</span>}
                    </div>
                </div>
            ),
            email: <span className="truncate">{user.email}</span>,
            posts: user.post_count,
            status: user.suspended_at ? (
                <div className="flex flex-col gap-[2px]">
                    <span className="self-start text-[11px] font-[700] uppercase tracking-[0.08em] px-[8px] py-[2px] rounded-full bg-[var(--color-error)] text-[var(--color-error-foreground)]">Suspended</span>
                    <span className="text-[12px] text-[var(--muted-foreground)]">
                        {formatDateTime(user.suspended_at)}{user.suspended_by_username ? ` · by ${user.suspended_by_username}` : ''}
                    </span>
                </div>
            ) : (
                <span className="text-[11px] font-[700] uppercase tracking-[0.08em] px-[8px] py-[2px] rounded-full bg-[var(--color-success)] text-[var(--color-success-foreground)]">Active</span>
            ),
            actions: user.suspended_at ? (
                <button onClick={() => setSuspended(user, false)} disabled={saving} className={buttonClass}>
                    {saving ? 'Unsuspending…' : 'Unsuspend'}
                </button>
            ) : confirmingId === user.user_id ? (
                <div className="flex gap-[8px]">
                    <button onClick={() => setConfirmingId(null)} disabled={saving} className={buttonClass}>Cancel</button>
                    <button onClick={() => setSuspended(user, true)} disabled={saving} className={dangerButtonClass} title="Signs them out and blocks login">
                        {saving ? 'Suspending…' : 'Yes, suspend'}
                    </button>
                </div>
            ) : (
                <button onClick={() => setConfirmingId(user.user_id)} className={buttonClass}>Suspend</button>
            ),
        };
    });

    return (
        <ProtectedRoute>
            <div className="flex w-full h-full bg-[var(--background)] overflow-hidden">
                <Sidebar activeTab="users" />

                <main className="flex-1 h-full flex flex-col p-[32px] gap-[24px] overflow-auto">
                    <h1 className="text-[32px] font-[600] text-[var(--foreground)] font-primary">Users</h1>

                    <div className="flex flex-wrap items-center gap-[16px]">
                        <div className="relative w-[360px] max-w-full">
                            <Search className="absolute left-[14px] top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-[var(--muted-foreground)]" />
                            <input
                                type="search"
                                value={search}
                                onChange={event => setSearch(event.target.value)}
                                placeholder="Search username, name or email"
                                aria-label="Search users"
                                className="w-full h-[44px] pl-[42px] pr-[16px] rounded-full border border-[var(--border)] bg-transparent text-[16px] focus:outline-none focus:border-[var(--primary)]"
                            />
                        </div>
                        <div className="flex gap-[8px]">
                            {FILTERS.map(f => (
                                <button
                                    key={f.value}
                                    onClick={() => setFilter(f.value)}
                                    className={`h-[36px] px-[16px] rounded-full text-[14px] font-[700] font-primary cursor-pointer transition-colors ${filter === f.value ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'bg-[var(--muted)] text-[var(--foreground)] hover:brightness-95'}`}
                                >
                                    {f.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {error && <span className="text-[14px] text-[var(--destructive)] font-primary">{error}</span>}

                    {isLoading && users.length === 0 ? (
                        <div className="w-8 h-8 border-4 border-[var(--primary)]/30 border-t-[var(--primary)] rounded-full animate-spin" />
                    ) : users.length === 0 && !error ? (
                        <span className="text-[14px] text-[var(--muted-foreground)] font-primary">
                            {query ? `No users match “${query}”.` : filter === 'suspended' ? 'No suspended users.' : 'No users yet.'}
                        </span>
                    ) : (
                        <>
                            <DataTable columns={columns} data={tableData} />
                            {users.length === 100 && (
                                <span className="text-[13px] text-[var(--muted-foreground)] font-primary">Showing the first 100. Search to narrow it down.</span>
                            )}
                        </>
                    )}
                </main>
            </div>
        </ProtectedRoute>
    );
}

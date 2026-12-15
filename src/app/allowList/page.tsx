'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Sidebar } from '@/components/Sidebar';
import { fetchWithAuth } from '@/lib/api';

type EmailMode = 'off' | 'allowlist' | 'live';
const EMAIL_MODES: EmailMode[] = ['off', 'allowlist', 'live'];
const MODE_KEYS = ['stored_mode', 'effective_mode', 'mode', 'email_mode', 'emailMode', 'current_mode', 'currentMode', 'value', 'setting_value'];
const RESPONSE_WRAPPER_KEYS = ['data', 'result', 'settings'];

function parseEmailMode(value: unknown, depth = 0): EmailMode | null {
    if (typeof value === 'string') {
        const normalized = value.trim().toLowerCase();
        return EMAIL_MODES.find((mode) => mode === normalized) ?? null;
    }

    if (typeof value !== 'object' || value === null || depth >= 3) {
        return null;
    }

    const record = value as Record<string, unknown>;
    for (const key of MODE_KEYS) {
        if (key in record) {
            const mode = parseEmailMode(record[key], depth + 1);
            if (mode) return mode;
        }
    }
    for (const key of RESPONSE_WRAPPER_KEYS) {
        if (key in record) {
            const mode = parseEmailMode(record[key], depth + 1);
            if (mode) return mode;
        }
    }
    return null;
}

function parseEmailModeField(value: unknown, fieldName: string, depth = 0): EmailMode | null {
    if (typeof value !== 'object' || value === null || depth >= 3) {
        return null;
    }

    const record = value as Record<string, unknown>;
    if (fieldName in record) {
        const mode = parseEmailMode(record[fieldName]);
        if (mode) return mode;
    }
    for (const key of RESPONSE_WRAPPER_KEYS) {
        if (key in record) {
            const mode = parseEmailModeField(record[key], fieldName, depth + 1);
            if (mode) return mode;
        }
    }
    return null;
}

function describeModeResponse(value: unknown) {
    if (typeof value !== 'object' || value === null) {
        return `Received ${JSON.stringify(value)}`;
    }

    const record = value as Record<string, unknown>;
    const fields = Object.keys(record).join(', ') || 'none';
    const modeFields = MODE_KEYS
        .filter((key) => key in record)
        .map((key) => {
            const field = record[key];
            const description = typeof field === 'object' && field !== null
                ? `object with fields: ${Object.keys(field).join(', ') || 'none'}`
                : JSON.stringify(field);
            return `${key}: ${description}`;
        });

    return `Response fields: ${fields}${modeFields.length ? `; ${modeFields.join('; ')}` : ''}`;
}

function isAllowlistEntryRow(entry: unknown): entry is { entry: string; created_at: string } {
    return typeof entry === 'object'
        && entry !== null
        && 'entry' in entry
        && typeof entry.entry === 'string';
}

export default function EmailAllowlistPage() {
    const [entries, setEntries] = useState<string[]>([]);
    const [emailMode, setEmailMode] = useState<EmailMode | null>(null);
    const [effectiveEmailMode, setEffectiveEmailMode] = useState<EmailMode | null>(null);
    const [email, setEmail] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [isAllowlistReady, setIsAllowlistReady] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [isModeLoading, setIsModeLoading] = useState(true);
    const [isModeSaving, setIsModeSaving] = useState(false);
    const [modeError, setModeError] = useState<string | null>(null);
    const [modeSuccess, setModeSuccess] = useState<string | null>(null);

    const fetchAllowlist = useCallback(async () => {
        setIsLoading(true);
        setIsAllowlistReady(false);
        setError(null);
        try {
            const response = await fetchWithAuth('/api/admin/email-allowlist');
            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.error || data.message || 'Failed to fetch email allowlist');
            }

            const allowlist = Array.isArray(data) ? data : data.entries;
            if (!Array.isArray(allowlist) || !allowlist.every((entry) => typeof entry === 'string' || isAllowlistEntryRow(entry))) {
                throw new Error('The server returned an invalid email allowlist');
            }
            setEntries(allowlist.map((entry) => typeof entry === 'string' ? entry : entry.entry));
            setIsAllowlistReady(true);
        } catch (err) {
            console.error(err);
            setError(err instanceof Error ? err.message : 'Failed to fetch email allowlist');
        } finally {
            setIsLoading(false);
        }
    }, []);

    const fetchEmailMode = useCallback(async () => {
        setIsModeLoading(true);
        setModeError(null);
        try {
            const response = await fetchWithAuth('/api/admin/email-mode');
            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.error || data.message || 'Failed to fetch email mode');
            }

            const mode = parseEmailModeField(data, 'stored_mode') ?? parseEmailMode(data);
            if (!mode) {
                throw new Error(`The server returned an invalid email mode. ${describeModeResponse(data)}`);
            }
            setEmailMode(mode);
            setEffectiveEmailMode(parseEmailModeField(data, 'effective_mode') ?? mode);
        } catch (err) {
            console.error(err);
            setModeError(err instanceof Error ? err.message : 'Failed to fetch email mode');
        } finally {
            setIsModeLoading(false);
        }
    }, []);

    useEffect(() => {
        void fetchAllowlist();
        void fetchEmailMode();
    }, [fetchAllowlist, fetchEmailMode]);

    const handleModeChange = async (mode: EmailMode) => {
        if (mode === emailMode || isModeSaving) return;

        setIsModeSaving(true);
        setModeError(null);
        setModeSuccess(null);
        try {
            const response = await fetchWithAuth('/api/admin/email-mode', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ mode }),
            });
            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.error || data.message || 'Failed to update email mode');
            }

            const updatedMode = parseEmailModeField(data, 'stored_mode') ?? parseEmailMode(data) ?? mode;
            setEmailMode(updatedMode);
            setEffectiveEmailMode(parseEmailModeField(data, 'effective_mode') ?? updatedMode);
            setModeSuccess('Email mode updated successfully.');
        } catch (err) {
            console.error(err);
            setModeError(err instanceof Error ? err.message : 'Failed to update email mode');
        } finally {
            setIsModeSaving(false);
        }
    };

    const handleAddEmail = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const newEntry = email.trim();
        if (!newEntry || !isAllowlistReady) return;

        if (entries.some((entry) => entry.toLowerCase() === newEntry.toLowerCase())) {
            setError('This email or domain is already on the allowlist.');
            return;
        }

        try {
            setIsSubmitting(true);
            setError(null);
            const response = await fetchWithAuth('/api/admin/email-allowlist', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ entries: [...entries, newEntry] }),
            });
            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.error || data.message || 'Failed to update email allowlist');
            }

            setEmail('');
            await fetchAllowlist();
        } catch (err) {
            console.error(err);
            setError(err instanceof Error ? err.message : 'Failed to update email allowlist');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <ProtectedRoute>
            <div className="flex w-full h-full bg-[var(--background)] overflow-hidden">
                <Sidebar activeTab="allowList" />
                <main className="flex-1 h-full flex flex-col p-[32px] gap-[24px] overflow-auto">
                    <div className="flex flex-col gap-[8px]">
                        <h1 className="text-[32px] font-[600] text-[var(--foreground)] font-primary">
                            Email Allowlist
                        </h1>
                        <p className="text-[14px] text-[var(--muted-foreground)]">
                            Manage the email addresses and domains permitted to receive test emails.
                        </p>
                    </div>

                    <section className="max-w-[640px] flex flex-col gap-[12px] p-[20px] border border-[var(--border)] rounded-xl">
                        <div>
                            <h2 className="text-[18px] font-[600] text-[var(--foreground)]">Email sending mode</h2>
                            <p className="mt-[4px] text-[14px] text-[var(--muted-foreground)]">
                                Choose whether emails are disabled, restricted to this allowlist, or sent normally.
                            </p>
                        </div>
                        {isModeLoading ? (
                            <p className="text-[14px] text-[var(--muted-foreground)]">Loading current mode…</p>
                        ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-[8px]" role="group" aria-label="Email sending mode">
                                {EMAIL_MODES.map((mode) => (
                                    <button
                                        key={mode}
                                        type="button"
                                        aria-pressed={emailMode === mode}
                                        disabled={isModeSaving || isModeLoading}
                                        onClick={() => void handleModeChange(mode)}
                                        className={`min-h-[44px] px-[12px] rounded-lg border text-[14px] font-[500] transition-colors disabled:opacity-50 ${
                                            emailMode === mode
                                                ? 'border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-foreground)]'
                                                : 'border-[var(--border)] text-[var(--foreground)] hover:bg-[var(--muted)]'
                                        }`}
                                    >
                                        {mode === 'off' ? 'Off' : mode === 'allowlist' ? 'Allowlist' : 'Live'}
                                    </button>
                                ))}
                            </div>
                        )}
                        {emailMode && !isModeLoading && (
                            <p className="text-[13px] text-[var(--muted-foreground)]">
                                Configured mode: {emailMode}. Effective mode: {effectiveEmailMode ?? emailMode}.{' '}
                                {(effectiveEmailMode ?? emailMode) === 'off'
                                    ? 'Email delivery is disabled.'
                                    : (effectiveEmailMode ?? emailMode) === 'allowlist'
                                        ? 'Only addresses and domains on this list may receive emails.'
                                        : 'Emails are sent without allowlist restrictions.'}
                            </p>
                        )}
                        {isModeSaving && <p className="text-[14px] text-[var(--muted-foreground)]">Updating mode…</p>}
                        {modeError && (
                            <div role="alert" className="flex items-center justify-between gap-[12px] text-[14px] text-[var(--color-error-foreground)]">
                                {modeError}
                                {!isModeLoading && emailMode === null && (
                                    <button type="button" onClick={() => void fetchEmailMode()} className="font-medium underline">
                                        Retry
                                    </button>
                                )}
                            </div>
                        )}
                        {modeSuccess && <p role="status" className="text-[14px] text-[var(--color-success-foreground)]">{modeSuccess}</p>}
                    </section>

                    <form onSubmit={handleAddEmail} className="flex items-end gap-[12px] max-w-[640px]">
                        <div className="flex-1 flex flex-col gap-[8px]">
                            <label htmlFor="allowlist-entry" className="text-[14px] font-[500] text-[var(--foreground)]">
                                Email or domain
                            </label>
                            <input
                                id="allowlist-entry"
                                type="text"
                                value={email}
                                onChange={(event) => setEmail(event.target.value)}
                                placeholder="jane@example.com or @example.com"
                                required
                                className="w-full h-[44px] px-[16px] rounded-xl border border-[var(--border)] bg-transparent text-[16px] focus:outline-none focus:border-[var(--primary)]"
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={isSubmitting || isLoading || !isAllowlistReady || !email.trim()}
                            className="h-[44px] px-[20px] rounded-full bg-[var(--primary)] text-[var(--primary-foreground)] flex items-center justify-center gap-[8px] hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            <Plus className="w-[18px] h-[18px]" />
                            Add
                        </button>
                    </form>

                    {error && (
                        <div role="alert" className="max-w-[640px] p-[12px] rounded-lg bg-[var(--color-error)] text-[var(--color-error-foreground)] flex items-center justify-between gap-[12px]">
                            {error}
                            {!isLoading && !isAllowlistReady && (
                                <button type="button" onClick={() => void fetchAllowlist()} className="font-medium underline">
                                    Retry
                                </button>
                            )}
                        </div>
                    )}

                    <section className="max-w-[640px] flex flex-col gap-[12px]" aria-label="Allowed email addresses">
                        <h2 className="text-[18px] font-[600] text-[var(--foreground)]">
                            Allowed emails and domains
                        </h2>
                        {isLoading ? (
                            <div className="flex items-center justify-center p-8">
                                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[var(--foreground)]" />
                            </div>
                        ) : entries.length === 0 ? (
                            <p className="p-[16px] border border-[var(--border)] rounded-xl text-[14px] text-[var(--muted-foreground)]">
                                No emails or domains are currently allowed.
                            </p>
                        ) : (
                            <ul className="flex flex-col border border-[var(--border)] rounded-xl divide-y divide-[var(--border)]">
                                {entries.map((entry) => (
                                    <li key={entry} className="px-[16px] py-[12px] text-[14px] text-[var(--foreground)]">
                                        {entry}
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>
                </main>
            </div>
        </ProtectedRoute>
    );
}

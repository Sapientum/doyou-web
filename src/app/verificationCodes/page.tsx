'use client';

import { FormEvent, useState } from 'react';
import { KeyRound, Search } from 'lucide-react';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Sidebar } from '@/components/Sidebar';
import { fetchWithAuth } from '@/lib/api';

interface EmailCode {
    code: string | number;
    expires_at: string;
    attempts?: number;
    created_at?: string;
}

interface EmailChange {
    code: string | number;
    user_id: number;
    current_email: string;
    expires_at: string;
    attempts: number;
    created_at: string;
}

interface EmailCodesResponse {
    email: string;
    user_exists: boolean;
    is_email_verified: boolean | null;
    email_allowed: boolean;
    verification: EmailCode | null;
    password_reset: Pick<EmailCode, 'code' | 'expires_at'> | null;
    email_change?: EmailChange | null;
    email_change_requests?: unknown;
}

interface EmailChangeCode {
    id?: string | number;
    code: string | number;
    expiresAt?: string | null;
    details: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function extractEmailChangeCodes(value: unknown): EmailChangeCode[] {
    if (Array.isArray(value)) {
        return value.flatMap(extractEmailChangeCodes);
    }
    if (!isRecord(value)) return [];

    const codeFields = Object.entries(value).reduce<Array<[string, string | number]>>((fields, [key, fieldValue]) => {
        if (key.toLowerCase().endsWith('code') && (typeof fieldValue === 'string' || typeof fieldValue === 'number')) {
            fields.push([key, fieldValue]);
        }
        return fields;
    }, []);
    if (codeFields.length > 0) {
        const preferredKeys = [
            'code',
            'verification_code',
            'email_change_code',
            'email_change_verification_code',
            'new_email_code',
            'new_email_verification_code',
        ];
        const [codeKey, code] = preferredKeys
            .map((key) => codeFields.find(([field]) => field.toLowerCase() === key))
            .find((field): field is [string, string | number] => field !== undefined) ?? codeFields[0];
        const text = (key: string) => {
            const fieldValue = value[key];
            return typeof fieldValue === 'string' ? fieldValue : null;
        };
        const createdAt = text('created_at');
        const details = [
            text('current_email') ? `Current email: ${text('current_email')}` : null,
            text('old_email') ? `From: ${text('old_email')}` : null,
            text('new_email') ? `To: ${text('new_email')}` : null,
            typeof value.user_id === 'number' ? `User ID: ${value.user_id}` : null,
            typeof value.attempts === 'number' ? `Attempts: ${value.attempts}` : null,
            createdAt ? `Created: ${formatDate(createdAt)}` : null,
            codeKey !== 'code' ? `Field: ${codeKey}` : null,
        ].filter(Boolean).join(' · ');
        const expiry = text('expires_at') ?? text('code_expires_at');

        return [{
            id: typeof value.id === 'string' || typeof value.id === 'number' ? value.id : undefined,
            code,
            expiresAt: expiry,
            details,
        }];
    }

    return Object.values(value).flatMap(extractEmailChangeCodes);
}

function formatDate(value: string) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

function CodeCard({
    title,
    code,
    expiresAt,
    details,
}: {
    title: string;
    code: string | number;
    expiresAt?: string | null;
    details?: string;
}) {
    return (
        <div className="flex flex-col gap-[12px] p-[20px] border border-[var(--border)] rounded-xl bg-[var(--card)]">
            <h3 className="text-[16px] font-[600] text-[var(--foreground)]">{title}</h3>
            <p className="font-mono text-[24px] tracking-[0.12em] text-[var(--foreground)] break-all">{code}</p>
            <div className="flex flex-col gap-[4px] text-[13px] text-[var(--muted-foreground)]">
                {expiresAt && <p>Expires: {formatDate(expiresAt)}</p>}
                {details && <p>{details}</p>}
            </div>
        </div>
    );
}

export default function VerificationCodesPage() {
    const [email, setEmail] = useState('');
    const [results, setResults] = useState<EmailCodesResponse | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleLookup = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const requestedEmail = email.trim();
        if (!requestedEmail) return;

        setIsLoading(true);
        setError(null);
        setResults(null);

        try {
            const response = await fetchWithAuth(
                `/api/admin/email-codes?email=${encodeURIComponent(requestedEmail)}`
            );
            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.error || data.message || 'Failed to fetch email codes');
            }
            setResults(data as EmailCodesResponse);
        } catch (err) {
            console.error(err);
            setError(err instanceof Error ? err.message : 'Failed to fetch email codes');
        } finally {
            setIsLoading(false);
        }
    };

    const emailChangeCodes = results
        ? [
            ...extractEmailChangeCodes(results.email_change),
            ...extractEmailChangeCodes(results.email_change_requests),
        ]
        : [];
    const emailChangeData = results ? results.email_change ?? results.email_change_requests : undefined;
    const hasEmailChangeData = emailChangeData != null
        && (!Array.isArray(emailChangeData) || emailChangeData.length > 0);

    return (
        <ProtectedRoute>
            <div className="flex w-full h-full bg-[var(--background)] overflow-hidden">
                <Sidebar activeTab="verificationCodes" />
                <main className="flex-1 h-full flex flex-col p-[32px] gap-[24px] overflow-auto">
                    <div className="flex flex-col gap-[8px]">
                        <h1 className="text-[32px] font-[600] text-[var(--foreground)] font-primary">
                            Verification Codes
                        </h1>
                        <p className="text-[14px] text-[var(--muted-foreground)]">
                            Look up current verification, password reset, and email change codes for an address.
                        </p>
                    </div>

                    <form onSubmit={handleLookup} className="flex items-end gap-[12px] max-w-[640px]">
                        <div className="flex-1 flex flex-col gap-[8px]">
                            <label htmlFor="lookup-email" className="text-[14px] font-[500] text-[var(--foreground)]">
                                Email address
                            </label>
                            <input
                                id="lookup-email"
                                type="email"
                                value={email}
                                onChange={(event) => setEmail(event.target.value)}
                                placeholder="jane@example.com"
                                required
                                className="w-full h-[44px] px-[16px] rounded-xl border border-[var(--border)] bg-transparent text-[16px] focus:outline-none focus:border-[var(--primary)]"
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={isLoading || !email.trim()}
                            className="h-[44px] px-[20px] rounded-full bg-[var(--primary)] text-[var(--primary-foreground)] flex items-center justify-center gap-[8px] hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            <Search className="w-[18px] h-[18px]" />
                            Look up
                        </button>
                    </form>

                    {error && (
                        <div role="alert" className="max-w-[640px] p-[12px] rounded-lg bg-[var(--color-error)] text-[var(--color-error-foreground)]">
                            {error}
                        </div>
                    )}

                    {isLoading && (
                        <div className="flex items-center justify-center p-8">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[var(--foreground)]" />
                        </div>
                    )}

                    {results && !isLoading && (
                        <section className="max-w-[800px] flex flex-col gap-[20px]" aria-label="Email code lookup results">
                            <div className="flex flex-col gap-[12px] p-[20px] border border-[var(--border)] rounded-xl">
                                <h2 className="text-[18px] font-[600] text-[var(--foreground)]">{results.email}</h2>
                                <dl className="grid grid-cols-1 sm:grid-cols-3 gap-[12px] text-[14px]">
                                    <div>
                                        <dt className="text-[var(--muted-foreground)]">User exists</dt>
                                        <dd className="text-[var(--foreground)]">{results.user_exists ? 'Yes' : 'No'}</dd>
                                    </div>
                                    <div>
                                        <dt className="text-[var(--muted-foreground)]">Email verified</dt>
                                        <dd className="text-[var(--foreground)]">
                                            {results.is_email_verified === null ? 'Unknown' : results.is_email_verified ? 'Yes' : 'No'}
                                        </dd>
                                    </div>
                                    <div>
                                        <dt className="text-[var(--muted-foreground)]">Email allowed</dt>
                                        <dd className="text-[var(--foreground)]">{results.email_allowed ? 'Yes' : 'No'}</dd>
                                    </div>
                                </dl>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-[16px]">
                                {results.verification && (
                                    <CodeCard
                                        title="Email verification"
                                        code={results.verification.code}
                                        expiresAt={results.verification.expires_at}
                                        details={[
                                            results.verification.attempts !== undefined
                                                ? `Attempts: ${results.verification.attempts}`
                                                : null,
                                            results.verification.created_at
                                                ? `Created: ${formatDate(results.verification.created_at)}`
                                                : null,
                                        ].filter(Boolean).join(' · ')}
                                    />
                                )}
                                {results.password_reset && (
                                    <CodeCard
                                        title="Password reset"
                                        code={results.password_reset.code}
                                        expiresAt={results.password_reset.expires_at}
                                    />
                                )}
                                {emailChangeCodes.map((request, index) => (
                                    <CodeCard
                                        key={request.id ?? `${request.code}-${index}`}
                                        title="Email change"
                                        code={request.code}
                                        expiresAt={request.expiresAt}
                                        details={request.details}
                                    />
                                ))}
                            </div>

                            {!results.verification && !results.password_reset && emailChangeCodes.length === 0 && (
                                <div className="flex items-center gap-[10px] p-[16px] border border-[var(--border)] rounded-xl text-[14px] text-[var(--muted-foreground)]">
                                    <KeyRound className="w-[18px] h-[18px]" />
                                    {hasEmailChangeData
                                        ? 'Email change data was returned, but no code field was recognized.'
                                        : 'No current verification, password reset, or email change codes were found.'}
                                </div>
                            )}
                            {hasEmailChangeData && emailChangeCodes.length === 0 && (
                                <details className="max-w-[800px] text-[13px] text-[var(--muted-foreground)]">
                                    <summary className="cursor-pointer">Email change response details</summary>
                                    <pre className="mt-[8px] max-h-[320px] overflow-auto whitespace-pre-wrap break-all rounded-lg border border-[var(--border)] p-[12px]">
                                        {JSON.stringify(emailChangeData, null, 2)}
                                    </pre>
                                </details>
                            )}
                        </section>
                    )}
                </main>
            </div>
        </ProtectedRoute>
    );
}

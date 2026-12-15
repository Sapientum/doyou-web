"use client";

import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { fetchWithAuth } from '@/lib/api';
import { ChevronLeft, Info } from 'lucide-react';

export interface LegalDocument {
    id?: string;
    type_key: string;
    version: string;
    language: string;
    published: boolean;
    content_markdown: string;
    created_at?: string;
}

interface LegalEditorProps {
    initialDocument?: LegalDocument;
    onClose: () => void;
    onSaved: () => void;
}

export function LegalEditor({ initialDocument, onClose, onSaved }: LegalEditorProps) {
    const [typeKey, setTypeKey] = useState(initialDocument?.type_key || 'privacy_policy');
    const [version, setVersion] = useState(initialDocument?.version || '1.0');
    const [language, setLanguage] = useState(initialDocument?.language || 'en');
    const [content, setContent] = useState(initialDocument?.content_markdown || '');
    const [published, setPublished] = useState(initialDocument?.published || false);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleSave = async () => {
        setIsSaving(true);
        setError(null);
        try {
            const res = await fetchWithAuth('/api/legal/document', {
                method: 'POST',
                body: JSON.stringify({
                    type_key: typeKey,
                    version,
                    language,
                    content_markdown: content,
                    published
                })
            });

            if (!res.ok) {
                let msg = 'Failed to save document';
                try {
                    const data = await res.json();
                    msg = data.error || data.message || msg;
                } catch (e) { }
                throw new Error(msg);
            }

            onSaved();
            onClose();
        } catch (err: any) {
            setError(err.message);
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div className="flex flex-col h-full bg-[var(--background)]">
            {/* Header */}
            <div className="flex items-center justify-between pb-6 border-b border-[var(--border)] mb-6 flex-shrink-0">
                <div className="flex items-center gap-4">
                    <button onClick={onClose} className="p-2 hover:bg-[var(--muted)] rounded-full transition-colors flex-shrink-0">
                        <ChevronLeft className="w-6 h-6 text-[var(--foreground)]" />
                    </button>
                    <h2 className="text-[24px] font-[600] text-[var(--foreground)] font-primary">
                        {initialDocument ? 'Edit Document Draft' : 'Create New Document'}
                    </h2>
                </div>
                <div className="flex items-center gap-6">
                    <label className="flex items-center gap-2 cursor-pointer text-[14px] font-medium text-[var(--foreground)] select-none hover:opacity-80">
                        <input
                            type="checkbox"
                            checked={published}
                            onChange={(e) => setPublished(e.target.checked)}
                            className="w-[18px] h-[18px] rounded-[4px] border-[var(--border)] text-[var(--primary)] focus:ring-0 focus:ring-offset-0 bg-[var(--card)] cursor-pointer accent-[var(--primary)]"
                        />
                        Publish instantly
                    </label>
                    <button
                        onClick={handleSave}
                        disabled={isSaving || !content.trim() || !version.trim() || !language.trim()}
                        className="px-[24px] py-[10px] bg-[var(--primary)] text-[var(--primary-foreground)] rounded-full font-[500] hover:opacity-90 transition-opacity disabled:opacity-50"
                    >
                        {isSaving ? 'Saving...' : 'Save Document'}
                    </button>
                </div>
            </div>

            {error && (
                <div className="mb-6 p-4 bg-[var(--color-error)] border border-[var(--color-error-foreground)]/25 text-[var(--color-error-foreground)] rounded-lg text-sm flex-shrink-0">
                    {error}
                </div>
            )}

            {published && (
                <div className="mb-6 p-4 bg-[var(--color-warning)] border border-[var(--color-warning-foreground)]/25 text-[var(--color-warning-foreground)] rounded-lg text-sm flex items-start gap-3 flex-shrink-0">
                    <Info className="w-5 h-5 flex-shrink-0 mt-0.5" />
                    <p><strong>Warning:</strong> Publishing this document will automatically unpublish any currently active version for this document type and language.</p>
                </div>
            )}

            {/* Controls */}
            <div className="flex gap-6 mb-6 flex-shrink-0">
                <div className="flex-1">
                    <label className="block text-sm font-medium text-[var(--foreground)] mb-2">Document Type</label>
                    <select
                        value={typeKey}
                        onChange={(e) => setTypeKey(e.target.value)}
                        className="w-full p-3 rounded-xl border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)] appearance-none"
                    >
                        <option value="privacy_policy">Privacy Policy</option>
                        <option value="terms_of_service">Terms of Service</option>
                    </select>
                </div>
                <div className="flex-1">
                    <label className="block text-sm font-medium text-[var(--foreground)] mb-2">Version</label>
                    <input
                        type="text"
                        value={version}
                        onChange={(e) => setVersion(e.target.value)}
                        placeholder="e.g. 1.0"
                        className="w-full p-3 rounded-xl border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                    />
                </div>
                <div className="flex-1">
                    <label className="block text-sm font-medium text-[var(--foreground)] mb-2">Language</label>
                    <input
                        type="text"
                        value={language}
                        onChange={(e) => setLanguage(e.target.value)}
                        placeholder="e.g. en"
                        className="w-full p-3 rounded-xl border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                    />
                </div>
            </div>

            {/* Editor / Preview split */}
            <div className="flex-1 flex gap-6 min-h-0 pb-6">
                <div className="flex-1 flex flex-col border border-[var(--border)] rounded-xl overflow-hidden bg-[var(--card)] shadow-sm">
                    <div className="px-4 py-3 border-b border-[var(--border)] bg-[var(--muted)] text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)] flex-shrink-0">
                        Markdown Editor
                    </div>
                    <textarea
                        value={content}
                        onChange={(e) => setContent(e.target.value)}
                        className="flex-1 p-6 bg-transparent outline-none resize-none font-mono text-[14px] leading-relaxed text-[var(--foreground)]"
                        placeholder="# Your legal document text here..."
                    />
                </div>

                <div className="flex-1 flex flex-col border border-[var(--border)] rounded-xl overflow-hidden bg-[var(--card)] shadow-sm">
                    <div className="px-4 py-3 border-b border-[var(--border)] bg-[var(--muted)] text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)] flex-shrink-0">
                        Live Preview
                    </div>
                    <div className="flex-1 p-8 overflow-y-auto align-top text-[var(--foreground)] [&>h1]:text-3xl [&>h1]:font-bold [&>h1]:mb-6 [&>h2]:text-2xl [&>h2]:font-semibold [&>h2]:mt-8 [&>h2]:mb-4 [&>h3]:text-xl [&>h3]:font-medium [&>h3]:mt-6 [&>h3]:mb-3 [&>p]:mb-4 [&>p]:leading-relaxed [&>ul]:list-disc [&>ul]:pl-6 [&>ul]:mb-4 [&>ol]:list-decimal [&>ol]:pl-6 [&>ol]:mb-4 [&>li]:mb-2 [&>a]:text-[var(--primary)] [&>a]:underline hover:[&>a]:opacity-80">
                        <ReactMarkdown>{content || '*Preview will appear here...*'}</ReactMarkdown>
                    </div>
                </div>
            </div>
        </div>
    );
}

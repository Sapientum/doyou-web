"use client";

import React, { useState, useEffect } from 'react';
import { Sidebar } from '@/components/Sidebar';
import { DataTable } from '@/components/DataTable';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { fetchWithAuth } from '@/lib/api';
import { LegalEditor, LegalDocument } from '@/components/LegalEditor';
import { Plus } from 'lucide-react';

export default function LegalPage() {
    const [documents, setDocuments] = useState<LegalDocument[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isEditorOpen, setIsEditorOpen] = useState(false);
    const [editingDoc, setEditingDoc] = useState<LegalDocument | undefined>(undefined);

    useEffect(() => {
        fetchDocuments();
    }, []);

    const fetchDocuments = async () => {
        setIsLoading(true);
        try {
            const res = await fetchWithAuth('/api/legal/admin/documents');
            if (res.ok) {
                const data = await res.json();
                setDocuments(Array.isArray(data) ? data : []);
            }
        } catch (error) {
            console.error("Failed to fetch legal documents", error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleCreateNew = () => {
        setEditingDoc(undefined);
        setIsEditorOpen(true);
    };

    const handleEdit = (doc: LegalDocument) => {
        setEditingDoc(doc);
        setIsEditorOpen(true);
    };

    const formatType = (type: string) => {
        return type.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    };

    const columns = [
        { header: 'Type', accessor: 'type_key' },
        { header: 'Language', accessor: 'language' },
        { header: 'Version', accessor: 'version' },
        { header: 'Status', accessor: 'status' },
        { header: 'Created', accessor: 'date' },
        { header: 'Actions', accessor: 'actions' }
    ];

    const tableData = documents.map(doc => ({
        type_key: <span className="font-medium text-[var(--foreground)]">{formatType(doc.type_key)}</span>,
        language: <span className="uppercase text-[var(--muted-foreground)] text-[14px]">{doc.language}</span>,
        version: <span className="font-mono text-[14px]">{doc.version}</span>,
        status: (
            <span className={`text-[12px] px-[8px] py-[2px] rounded-full font-medium ${doc.published ? 'bg-[var(--color-success)] text-[var(--color-success-foreground)] border border-[var(--color-success-foreground)]/25' : 'bg-[var(--color-warning)] text-[var(--color-warning-foreground)] border border-[var(--color-warning-foreground)]/25'}`}>
                {doc.published ? 'Published' : 'Draft'}
            </span>
        ),
        date: <span className="text-[14px] text-[var(--muted-foreground)]">{new Date(doc.created_at || '').toLocaleDateString()}</span>,
        actions: (
            <button
                onClick={() => handleEdit(doc)}
                className="h-[32px] px-[16px] rounded-full bg-[var(--background)] border border-[var(--border)] shadow-sm hover:bg-[var(--muted)] text-[var(--foreground)] transition-colors text-[14px] font-[500]"
            >
                Edit / View
            </button>
        )
    }));

    return (
        <ProtectedRoute>
            <div className="flex w-full h-full bg-[var(--background)] overflow-hidden">
                <Sidebar activeTab="legal" />

                <main className="flex-1 h-full flex flex-col p-[32px] gap-[24px] overflow-auto">
                    {isEditorOpen ? (
                        <LegalEditor
                            initialDocument={editingDoc}
                            onClose={() => setIsEditorOpen(false)}
                            onSaved={fetchDocuments}
                        />
                    ) : (
                        <>
                            <div className="flex items-center justify-between">
                                <h1 className="text-[32px] font-[600] text-[var(--foreground)] font-primary">
                                    Legal Documents
                                </h1>
                                <button
                                    onClick={handleCreateNew}
                                    className="flex items-center gap-2 h-[44px] px-[20px] rounded-full bg-[var(--primary)] text-[var(--primary-foreground)] hover:opacity-90 transition-opacity font-[500] shadow-sm"
                                >
                                    <Plus className="w-5 h-5" />
                                    New Document
                                </button>
                            </div>

                            {isLoading ? (
                                <div className="flex-1 flex items-center justify-center">
                                    <div className="w-8 h-8 border-4 border-[var(--primary)]/30 border-t-[var(--primary)] rounded-full animate-spin" />
                                </div>
                            ) : documents.length === 0 ? (
                                <div className="flex-1 flex flex-col items-center justify-center text-[var(--muted-foreground)] gap-4 border-2 border-dashed border-[var(--border)] rounded-2xl m-4">
                                    <p className="text-[16px]">No legal documents found.</p>
                                    <button
                                        onClick={handleCreateNew}
                                        className="text-[var(--primary)] font-medium hover:underline text-[15px]"
                                    >
                                        Create your first document
                                    </button>
                                </div>
                            ) : (
                                <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl overflow-hidden shadow-sm">
                                    <DataTable columns={columns} data={tableData} />
                                </div>
                            )}
                        </>
                    )}
                </main>
            </div>
        </ProtectedRoute>
    );
}

'use client';

import React, { useState, useEffect } from 'react';
import { Sidebar } from '@/components/Sidebar';
import { DataTable } from '@/components/DataTable';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { fetchWithAuth } from '@/lib/api';

interface Setting {
    setting_key: string;
    setting_value: string;
}

export default function SettingsPage() {
    const [settings, setSettings] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [isEditing, setIsEditing] = useState(false);

    const [newSettingKey, setNewSettingKey] = useState('');
    const [newSettingValue, setNewSettingValue] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const fetchSettings = async () => {
        try {
            setIsLoading(true);
            const response = await fetchWithAuth('/api/admin/settings');
            if (!response.ok) {
                throw new Error('Failed to fetch settings');
            }
            const data = await response.json();

            // Safely extract the array or parse an object-mapped dictionary
            let rawSettings: any[] = [];
            if (Array.isArray(data)) {
                rawSettings = data;
            } else if (data && typeof data === 'object') {
                if (Array.isArray(data.data)) {
                    rawSettings = data.data;
                } else if (Array.isArray(data.settings)) {
                    rawSettings = data.settings;
                } else {
                    const dict = data.settings || data;
                    rawSettings = Object.entries(dict).map(([k, v]) => ({
                        setting_key: k,
                        setting_value: typeof v === 'object' ? JSON.stringify(v) : String(v)
                    }));
                }
            }

            // Transform data for DataTable
            const mappedSettings = rawSettings.map((setting: any) => ({
                ...setting,
                key: setting.setting_key ?? setting.key,
                value: setting.setting_value ?? setting.value,
                actions: (
                    <button
                        onClick={() => {
                            setNewSettingKey(setting.setting_key ?? setting.key);
                            setNewSettingValue(setting.setting_value ?? setting.value);
                            setIsEditing(true);
                            setIsAddModalOpen(true);
                        }}
                        className="h-[40px] px-[16px] py-[10px] rounded-full bg-[var(--background)] border border-[var(--border)] shadow-[0px_1px_1.75px_0px_#0000000d] cursor-pointer flex items-center justify-center gap-[6px] hover:bg-[var(--foreground)] hover:bg-opacity-5 transition-colors"
                    >
                        <span className="text-[14px] font-[500] font-primary text-[var(--foreground)] text-center leading-[1.428]">Edit</span>
                    </button>
                )
            }));

            setSettings(mappedSettings);
        } catch (err) {
            console.error(err);
            setError(err instanceof Error ? err.message : 'An error occurred');
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchSettings();
    }, []);

    const handleAddSetting = async () => {
        if (!newSettingKey.trim() || !newSettingValue.trim()) return;

        try {
            setIsSubmitting(true);
            setError(null);
            const response = await fetchWithAuth('/api/admin/settings', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    settings: {
                        [newSettingKey.trim()]: newSettingValue.trim()
                    }
                }),
            });

            if (!response.ok) {
                const errData = await response.json().catch(() => ({}));
                throw new Error(errData.error || errData.message || 'Failed to save setting');
            }

            setIsAddModalOpen(false);
            setNewSettingKey('');
            setNewSettingValue('');
            await fetchSettings();
        } catch (err) {
            console.error(err);
            setError(err instanceof Error ? err.message : 'An error occurred while saving.');
        } finally {
            setIsSubmitting(false);
        }
    };

    const columns = [
        {
            header: 'Key',
            accessor: 'key',
        },
        {
            header: 'Value',
            accessor: 'value',
        },
        {
            header: 'Actions',
            accessor: 'actions',
            width: 'w-[120px]'
        }
    ];

    return (
        <ProtectedRoute>
            <div className="flex w-full h-full bg-[var(--background)] overflow-hidden">
                <Sidebar activeTab="settings" />

                <main className="flex-1 h-full flex flex-col p-[32px] gap-[24px] overflow-auto relative">
                    <div className="flex flex-row items-center justify-between w-full">
                        <h1 className="text-[32px] font-[600] text-[var(--foreground)] font-primary">
                            Settings
                        </h1>
                        <button
                            onClick={() => {
                                setNewSettingKey('');
                                setNewSettingValue('');
                                setIsEditing(false);
                                setIsAddModalOpen(true);
                            }}
                            className="h-[40px] px-[24px] py-[10px] rounded-full bg-[var(--foreground)] text-[var(--background)] flex items-center justify-center cursor-pointer hover:opacity-90 transition-opacity"
                        >
                            <span className="text-[14px] font-[600] font-primary">Add setting</span>
                        </button>
                    </div>

                    {isLoading && settings.length === 0 ? (
                        <div className="flex items-center justify-center p-8">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[var(--foreground)]"></div>
                        </div>
                    ) : error ? (
                        <div className="p-4 bg-[var(--color-error)] text-[var(--color-error-foreground)] rounded-lg">
                            {error}
                        </div>
                    ) : (
                        <DataTable columns={columns} data={settings} />
                    )}

                    {isAddModalOpen && (
                        <div className="absolute inset-0 z-50 flex items-center justify-center bg-[var(--primary)]/40 backdrop-blur-sm">
                            <div className="w-[400px] bg-[var(--background)] rounded-2xl shadow-xl flex flex-col overflow-hidden border border-[var(--border)]">
                                <div className="flex flex-row items-center justify-between px-[24px] py-[20px] border-b border-[var(--border)]">
                                    <h2 className="text-[20px] font-[600] text-[var(--foreground)] font-primary">
                                        {isEditing ? 'Edit setting' : 'Add new setting'}
                                    </h2>
                                    <button
                                        onClick={() => setIsAddModalOpen(false)}
                                        className="w-[32px] h-[32px] flex items-center justify-center rounded-full hover:bg-[var(--foreground)] hover:bg-opacity-5 transition-colors"
                                    >
                                        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
                                            <path d="M14 1.41L12.59 0L7 5.59L1.41 0L0 1.41L5.59 7L0 12.59L1.41 14L7 8.41L12.59 14L14 12.59L8.41 7L14 1.41Z" fill="currentColor" />
                                        </svg>
                                    </button>
                                </div>
                                <div className="flex flex-col p-[24px] gap-[20px]">
                                    <div className="flex flex-col gap-[8px]">
                                        <label className="text-[14px] font-[500] text-[var(--foreground)] font-primary">
                                            Setting Key
                                        </label>
                                        <input
                                            type="text"
                                            value={newSettingKey}
                                            disabled={isEditing}
                                            onChange={(e) => setNewSettingKey(e.target.value)}
                                            placeholder="e.g. maintenance_mode"
                                            className="w-full h-[48px] px-[16px] rounded-xl border border-[var(--border)] bg-transparent focus:outline-none focus:border-[var(--foreground)] transition-colors text-[16px] font-primary disabled:opacity-50 disabled:cursor-not-allowed"
                                        />
                                    </div>
                                    <div className="flex flex-col gap-[8px]">
                                        <label className="text-[14px] font-[500] text-[var(--foreground)] font-primary">
                                            Setting Value
                                        </label>
                                        <input
                                            type="text"
                                            value={newSettingValue}
                                            onChange={(e) => setNewSettingValue(e.target.value)}
                                            placeholder="e.g. true"
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') {
                                                    handleAddSetting();
                                                }
                                            }}
                                            className="w-full h-[48px] px-[16px] rounded-xl border border-[var(--border)] bg-transparent focus:outline-none focus:border-[var(--foreground)] transition-colors text-[16px] font-primary"
                                        />
                                    </div>
                                    <button
                                        onClick={handleAddSetting}
                                        disabled={isSubmitting || !newSettingKey.trim() || !newSettingValue.trim()}
                                        className="w-full h-[48px] mt-[8px] rounded-full bg-[var(--foreground)] text-[var(--background)] flex items-center justify-center hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        {isSubmitting ? (
                                            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-[var(--background)]"></div>
                                        ) : (
                                            <span className="text-[16px] font-[600] font-primary">Save Setting</span>
                                        )}
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                </main>
            </div>
        </ProtectedRoute>
    );
}

"use client";

import React, { useEffect, useState, useRef } from 'react';
import { Mail, Flag, Users, List, ChevronDown, LogOut, FileText, Settings, MailPlus, KeyRound } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

interface SidebarProps {
    activeTab: 'support' | 'flagged' | 'users' | 'hobbies' | 'legal' | 'settings' | 'allowList' | 'verificationCodes';
}

export const Sidebar: React.FC<SidebarProps> = ({ activeTab }) => {
    const [user, setUser] = useState<{ name: string; username: string; email: string } | null>(null);
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);
    const router = useRouter();

    useEffect(() => {
        const storedUser = localStorage.getItem('adminUser');
        if (storedUser) {
            try {
                setUser(JSON.parse(storedUser));
            } catch (e) {
                console.error("Failed to parse admin user", e);
            }
        }
    }, []);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setIsMenuOpen(false);
            }
        };

        if (isMenuOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isMenuOpen]);

    const handleLogout = () => {
        localStorage.removeItem('adminAccessToken');
        localStorage.removeItem('adminRefreshToken');
        localStorage.removeItem('adminUser');
        router.push('/login');
    };

    return (
        <div className="w-[280px] h-full bg-[var(--sidebar)] border-r border-[var(--sidebar-border)] flex flex-col gap-[24px] shrink-0">
            <div className="flex flex-col justify-center h-[88px] px-[32px] py-[24px] border-b border-[var(--sidebar-border)] gap-[8px]">
                <div className="flex items-end gap-[10px]">
                    <div className="doyou-wordmark w-[116px]" role="img" aria-label="DoYou" />
                    <span className="text-[11px] font-[800] uppercase tracking-[0.2em] text-[var(--sidebar-foreground)] font-primary pb-[2px]">Admin</span>
                </div>
            </div>

            <div className="flex-1 flex flex-col px-[16px] min-h-0 overflow-y-auto">
                <div className="flex items-center px-[16px] py-[16px] shrink-0">
                    <span className="text-[11px] font-[800] uppercase tracking-[0.2em] text-[var(--sidebar-foreground)] opacity-70 font-primary leading-[1.14]">Menu</span>
                </div>

                <Link href="/" className={`flex items-center w-[248px] px-[16px] py-[12px] rounded-full gap-[16px] mb-[8px] shrink-0 ${activeTab === 'support' ? 'bg-[var(--sidebar-accent)] text-[var(--sidebar-accent-foreground)] font-[600] shadow-[inset_0px_1px_0px_0px_rgba(255,255,255,0.18)]' : 'bg-transparent text-[var(--sidebar-foreground)] hover:bg-[var(--sidebar-accent)]/50 hover:text-[var(--sidebar-accent-foreground)] transition-colors'}`}>
                    <Mail className="w-[24px] h-[24px]" />
                    <span className="text-[16px] font-secondary leading-[1.5]">Support</span>
                </Link>

                <Link href="/flagged" className={`flex items-center w-[248px] px-[16px] py-[12px] rounded-full gap-[16px] mb-[8px] shrink-0 ${activeTab === 'flagged' ? 'bg-[var(--sidebar-accent)] text-[var(--sidebar-accent-foreground)] font-[600] shadow-[inset_0px_1px_0px_0px_rgba(255,255,255,0.18)]' : 'bg-transparent text-[var(--sidebar-foreground)] hover:bg-[var(--sidebar-accent)]/50 hover:text-[var(--sidebar-accent-foreground)] transition-colors'}`}>
                    <Flag className="w-[24px] h-[24px]" />
                    <span className="text-[16px] font-secondary leading-[1.5]">Flagged Content</span>
                </Link>

                <Link href="/users" className={`flex items-center w-[248px] px-[16px] py-[12px] rounded-full gap-[16px] mb-[8px] shrink-0 ${activeTab === 'users' ? 'bg-[var(--sidebar-accent)] text-[var(--sidebar-accent-foreground)] font-[600] shadow-[inset_0px_1px_0px_0px_rgba(255,255,255,0.18)]' : 'bg-transparent text-[var(--sidebar-foreground)] hover:bg-[var(--sidebar-accent)]/50 hover:text-[var(--sidebar-accent-foreground)] transition-colors'}`}>
                    <Users className="w-[24px] h-[24px]" />
                    <span className="text-[16px] font-secondary leading-[1.5]">Users</span>
                </Link>

                <Link href="/hobbies" className={`flex items-center w-[248px] px-[16px] py-[12px] rounded-full gap-[16px] mb-[8px] shrink-0 ${activeTab === 'hobbies' ? 'bg-[var(--sidebar-accent)] text-[var(--sidebar-accent-foreground)] font-[600] shadow-[inset_0px_1px_0px_0px_rgba(255,255,255,0.18)]' : 'bg-transparent text-[var(--sidebar-foreground)] hover:bg-[var(--sidebar-accent)]/50 hover:text-[var(--sidebar-accent-foreground)] transition-colors'}`}>
                    <List className="w-[24px] h-[24px]" />
                    <span className="text-[16px] font-secondary leading-[1.5]">Manage Hobbies</span>
                </Link>

                <Link href="/legal" className={`flex items-center w-[248px] px-[16px] py-[12px] rounded-full gap-[16px] mb-[8px] shrink-0 ${activeTab === 'legal' ? 'bg-[var(--sidebar-accent)] text-[var(--sidebar-accent-foreground)] font-[600] shadow-[inset_0px_1px_0px_0px_rgba(255,255,255,0.18)]' : 'bg-transparent text-[var(--sidebar-foreground)] hover:bg-[var(--sidebar-accent)]/50 hover:text-[var(--sidebar-accent-foreground)] transition-colors'}`}>
                    <FileText className="w-[24px] h-[24px]" />
                    <span className="text-[16px] font-secondary leading-[1.5]">Legal Documents</span>
                </Link>

                <Link href="/settings" className={`flex items-center w-[248px] px-[16px] py-[12px] rounded-full gap-[16px] mb-[8px] shrink-0 ${activeTab === 'settings' ? 'bg-[var(--sidebar-accent)] text-[var(--sidebar-accent-foreground)] font-[600] shadow-[inset_0px_1px_0px_0px_rgba(255,255,255,0.18)]' : 'bg-transparent text-[var(--sidebar-foreground)] hover:bg-[var(--sidebar-accent)]/50 hover:text-[var(--sidebar-accent-foreground)] transition-colors'}`}>
                    <Settings className="w-[24px] h-[24px]" />
                    <span className="text-[16px] font-secondary leading-[1.5]">Settings</span>
                </Link>

                <Link href="/allowList" className={`flex items-center w-[248px] px-[16px] py-[12px] rounded-full gap-[16px] mb-[8px] shrink-0 ${activeTab === 'allowList' ? 'bg-[var(--sidebar-accent)] text-[var(--sidebar-accent-foreground)] font-[600] shadow-[inset_0px_1px_0px_0px_rgba(255,255,255,0.18)]' : 'bg-transparent text-[var(--sidebar-foreground)] hover:bg-[var(--sidebar-accent)]/50 hover:text-[var(--sidebar-accent-foreground)] transition-colors'}`}>
                    <MailPlus className="w-[24px] h-[24px]" />
                    <span className="text-[16px] font-secondary leading-[1.5]">Email Allowlist</span>
                </Link>

                <Link href="/verificationCodes" className={`flex items-center w-[248px] px-[16px] py-[12px] rounded-full gap-[16px] mb-[8px] shrink-0 ${activeTab === 'verificationCodes' ? 'bg-[var(--sidebar-accent)] text-[var(--sidebar-accent-foreground)] font-[600] shadow-[inset_0px_1px_0px_0px_rgba(255,255,255,0.18)]' : 'bg-transparent text-[var(--sidebar-foreground)] hover:bg-[var(--sidebar-accent)]/50 hover:text-[var(--sidebar-accent-foreground)] transition-colors'}`}>
                    <KeyRound className="w-[24px] h-[24px]" />
                    <span className="text-[16px] font-secondary leading-[1.5]">Verification Codes</span>
                </Link>
            </div>

            <div className="relative" ref={menuRef}>
                <div
                    className="flex items-center px-[32px] py-[24px] border-t border-[var(--sidebar-border)] gap-[8px] cursor-pointer hover:bg-[var(--sidebar-accent)]/50 transition-colors"
                    onClick={() => setIsMenuOpen(!isMenuOpen)}
                >
                    <div className="flex-1 flex flex-col gap-[4px] min-w-0">
                        <span className="text-[16px] text-[var(--sidebar-accent-foreground)] font-secondary leading-[1.5] truncate">
                            {user?.name || user?.username || 'Admin User'}
                        </span>
                        <span className="text-[14px] text-[var(--sidebar-foreground)] opacity-70 font-secondary leading-[1.5] truncate">
                            {user?.email || 'admin@doyou'}
                        </span>
                    </div>
                    <ChevronDown className={`w-[24px] h-[24px] text-[var(--sidebar-foreground)] transition-transform duration-200 shrink-0 ${isMenuOpen ? 'rotate-180' : ''}`} />
                </div>

                {isMenuOpen && (
                    <div className="absolute bottom-[calc(100%-8px)] left-[16px] right-[16px] bg-[var(--card)] border border-[var(--border)] rounded-[var(--radius-m)] p-2 shadow-[var(--shadow-soft)] animate-in fade-in zoom-in-95 duration-200">
                        <button
                            onClick={handleLogout}
                            className="w-full flex items-center gap-3 px-4 py-3 text-sm font-secondary font-medium text-[var(--color-error-foreground)] hover:bg-[var(--color-error)] rounded-lg transition-colors"
                        >
                            <LogOut className="w-4 h-4" />
                            Sign Out
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

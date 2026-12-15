import React from 'react';

interface Column {
    header: string;
    width?: string;
    accessor: string;
}

interface Row {
    [key: string]: React.ReactNode;
}

interface DataTableProps {
    columns: Column[];
    data: Row[];
}

export const DataTable: React.FC<DataTableProps> = ({ columns, data }) => {
    return (
        <div className="w-full h-fit flex flex-col bg-[var(--card)] border border-[var(--border)] rounded-[var(--radius-m)] overflow-hidden shadow-[var(--shadow-soft)]">
            <div className="w-full flex h-[44px] border-b border-[var(--border)] items-center bg-[var(--muted)]">
                {columns.map((col, index) => (
                    <div
                        key={index}
                        className={`flex items-center px-[16px] py-[12px] gap-[8px] ${col.width ? col.width : 'flex-1'
                            }`}
                    >
                        <span className="text-[11px] font-[800] uppercase tracking-[0.12em] text-[var(--muted-foreground)] font-primary leading-[1.428]">
                            {col.header}
                        </span>
                    </div>
                ))}
            </div>

            {data.map((row, rowIndex) => (
                <div key={rowIndex} className="w-full flex min-h-[56px] items-center border-b border-[var(--border)] last:border-b-0 hover:bg-[var(--background)] transition-colors">
                    {columns.map((col, colIndex) => (
                        <div
                            key={colIndex}
                            className={`flex items-center px-[16px] py-[8px] gap-[8px] min-w-0 ${col.width ? col.width : 'flex-1'
                                }`}
                        >
                            <div className="text-[14px] text-[var(--foreground)] font-secondary truncate">
                                {row[col.accessor]}
                            </div>
                        </div>
                    ))}
                </div>
            ))}
        </div>
    );
};

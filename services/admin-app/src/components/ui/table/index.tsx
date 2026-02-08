// src/components/ui/table/index.tsx
import React, { ReactNode } from 'react';

// Types pour la définition des colonnes
export interface TableColumn<T> {
    key: string;
    title: string;
    render?: (record: T, index: number) => ReactNode;
    width?: number | string;
}

interface TableProps<T> {
    columns: TableColumn<T>[];
    data: T[];
    loading?: boolean;
    emptyText?: string;
    rowKey: keyof T | ((record: T) => string);
    className?: string;
}

export const Table = <T extends Record<string, any>>({
    columns,
    data,
    loading = false,
    emptyText = 'Aucune donnée',
    rowKey,
    className = '',
}: TableProps<T>) => {
    // Fonction pour obtenir la clé unique de chaque ligne
    const getRowKey = (record: T, index: number): string => {
        if (typeof rowKey === 'function') {
            return rowKey(record);
        }
        return record[rowKey]?.toString() || index.toString();
    };

    return (
        <div className={`overflow-x-auto scrollbar scrollbar-thin scrollbar-thumb-base-300 scrollbar-track-base-200 ${className}`}>
            <table className="table w-full table-zebra">
                <thead>
                    <tr>
                        {columns.map((column) => (
                            <th
                                key={column.key}
                                className="bg-primary text-primary-content"
                                style={{ width: column.width }}
                            >
                                {column.title}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {loading ? (
                        <tr>
                            <td colSpan={columns.length} className="py-4 text-center">
                                <div className="flex items-center justify-center space-x-2">
                                    <span className="loading loading-spinner loading-md"></span>
                                    <span>Chargement...</span>
                                </div>
                            </td>
                        </tr>
                    ) : data.length === 0 ? (
                        <tr>
                            <td colSpan={columns.length} className="py-4 text-center text-base-content/70">
                                {emptyText}
                            </td>
                        </tr>
                    ) : (
                        data.map((record, index) => (
                            <tr key={getRowKey(record, index)} className="hover">
                                {columns.map((column) => (
                                    <td key={`${getRowKey(record, index)}-${column.key}`}>
                                        {column.render ? column.render(record, index) : record[column.key]}
                                    </td>
                                ))}
                            </tr>
                        ))
                    )}
                </tbody>
            </table>
        </div>
    );
};
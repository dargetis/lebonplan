'use client';

import React, { useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import { useList } from '@refinedev/core';
import {
    Bell,
    BellRing,
    CheckCircle2,
    Clock3,
    Inbox,
    MailOpen,
    Search,
} from 'lucide-react';
import { MainLayout } from '@/components/layout/main-layout';
import { Pagination } from '@/components/ui/pagination';
import { translations } from '@/utils/i18n';
import { Notification } from '@/models';
import { axiosInstance } from '@/utils/axios-instance';
import { NOTIFICATIONS_SERVICE_URL } from '@/config/services';

type NotificationFilter = 'all' | 'unread' | 'read';

const PAGE_SIZE = 12;

const NotificationsPage = () => {
    const { locale = 'fr' } = useParams();
    const t = translations[locale as 'fr' | 'en'];
    const [page, setPage] = useState(1);
    const [activeFilter, setActiveFilter] = useState<NotificationFilter>('all');
    const [searchText, setSearchText] = useState('');

    const {
        result,
        query: { isLoading, refetch },
    } = useList<Notification>({
        resource: 'notifications',
        pagination: {
            currentPage: page,
            pageSize: PAGE_SIZE,
            mode: 'server',
        },
    });

    const notifications = (result?.data || []) as Notification[];
    const total = result?.total || 0;
    const unreadCount = notifications.filter((notification) => !notification.read).length;
    const [updatingNotificationId, setUpdatingNotificationId] = useState<number | null>(null);
    const [isMarkingAllRead, setIsMarkingAllRead] = useState(false);
    const filteredNotifications = useMemo(() => {
        const normalizedSearch = searchText.trim().toLowerCase();

        return notifications.filter((notification) => {
            const matchesFilter =
                activeFilter === 'all' ||
                (activeFilter === 'unread' && !notification.read) ||
                (activeFilter === 'read' && notification.read);
            const matchesSearch =
                normalizedSearch.length === 0 ||
                notification.message.toLowerCase().includes(normalizedSearch);

            return matchesFilter && matchesSearch;
        });
    }, [activeFilter, notifications, searchText]);

    const formatDate = (dateString: string) =>
        new Intl.DateTimeFormat(locale === 'en' ? 'en-US' : 'fr-FR', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        }).format(new Date(dateString));

    const filters: Array<{ key: NotificationFilter; label: string; count: number }> = [
        { key: 'all', label: 'Toutes', count: notifications.length },
        { key: 'unread', label: 'Non lues', count: unreadCount },
        { key: 'read', label: 'Lues', count: notifications.length - unreadCount },
    ];

    const markNotificationRead = async (notificationId: number) => {
        setUpdatingNotificationId(notificationId);
        try {
            await axiosInstance.post(`${NOTIFICATIONS_SERVICE_URL}/notifications/me/${notificationId}/read`);
            await refetch();
        } finally {
            setUpdatingNotificationId(null);
        }
    };

    const markAllNotificationsRead = async () => {
        setIsMarkingAllRead(true);
        try {
            await axiosInstance.post(`${NOTIFICATIONS_SERVICE_URL}/notifications/me/read-all`);
            await refetch();
        } finally {
            setIsMarkingAllRead(false);
        }
    };

    return (
        <MainLayout translations={t}>
            <div className="space-y-6">
                <section className="rounded-xl border border-base-300 bg-base-100 shadow-sm">
                    <div className="flex flex-col gap-4 border-b border-base-200 px-5 py-5 lg:flex-row lg:items-center lg:justify-between">
                        <div className="flex items-center gap-4">
                            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                <BellRing size={22} />
                            </span>
                            <div>
                                <h1 className="text-2xl font-semibold text-base-content">Notifications</h1>
                                <p className="mt-1 text-sm text-base-content/60">
                                    Suivi des alertes système et des événements importants de votre compte.
                                </p>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2 sm:flex">
                            <div className="rounded-lg border border-base-300 bg-base-200/40 px-4 py-2">
                                <p className="text-xs text-base-content/55">Total</p>
                                <p className="text-lg font-semibold text-base-content">{total}</p>
                            </div>
                            <div className="rounded-lg border border-primary/20 bg-primary/10 px-4 py-2">
                                <p className="text-xs text-primary/80">Non lues</p>
                                <p className="text-lg font-semibold text-primary">{unreadCount}</p>
                            </div>
                            <button
                                type="button"
                                className="btn btn-primary btn-sm h-auto min-h-0 px-4 py-2"
                                disabled={unreadCount === 0 || isMarkingAllRead}
                                onClick={markAllNotificationsRead}
                            >
                                {isMarkingAllRead ? (
                                    <span className="loading loading-spinner loading-xs" />
                                ) : (
                                    'Tout marquer comme lu'
                                )}
                            </button>
                        </div>
                    </div>

                    <div className="flex flex-col gap-3 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
                        <div className="join">
                            {filters.map((filter) => (
                                <button
                                    key={filter.key}
                                    type="button"
                                    className={`btn join-item btn-sm ${activeFilter === filter.key ? 'btn-primary' : 'btn-ghost'}`}
                                    onClick={() => setActiveFilter(filter.key)}
                                >
                                    {filter.label}
                                    <span className="badge badge-sm">{filter.count}</span>
                                </button>
                            ))}
                        </div>

                        <label className="input input-sm input-bordered flex w-full items-center gap-2 lg:w-80">
                            <Search size={15} className="text-base-content/45" />
                            <input
                                value={searchText}
                                onChange={(event) => setSearchText(event.target.value)}
                                className="grow"
                                placeholder="Rechercher une notification"
                            />
                        </label>
                    </div>
                </section>

                <section className="rounded-xl border border-base-300 bg-base-100 shadow-sm">
                    {isLoading ? (
                        <div className="flex items-center justify-center gap-3 py-16 text-sm text-base-content/60">
                            <span className="loading loading-spinner loading-md" />
                            Chargement des notifications
                        </div>
                    ) : filteredNotifications.length === 0 ? (
                        <div className="flex flex-col items-center justify-center px-6 py-20 text-center">
                            <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-base-200 text-base-content/45">
                                <Inbox size={25} />
                            </span>
                            <h2 className="text-base font-semibold text-base-content">
                                Aucune notification à afficher
                            </h2>
                            <p className="mt-2 max-w-md text-sm leading-6 text-base-content/60">
                                Modifiez le filtre ou la recherche pour retrouver une notification plus ancienne.
                            </p>
                        </div>
                    ) : (
                        <div className="divide-y divide-base-200">
                            {filteredNotifications.map((notification) => (
                                <article
                                    key={notification.id}
                                    className={`grid gap-4 px-5 py-4 transition hover:bg-base-200/50 md:grid-cols-[auto_1fr_auto] ${!notification.read ? 'bg-primary/5' : ''}`}
                                >
                                    <span
                                        className={`mt-1 flex h-10 w-10 items-center justify-center rounded-full ${notification.read ? 'bg-base-200 text-base-content/55' : 'bg-primary/10 text-primary'}`}
                                    >
                                        {notification.read ? <MailOpen size={18} /> : <Bell size={18} />}
                                    </span>

                                    <div className="min-w-0">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span
                                                className={`badge badge-sm ${notification.read ? 'badge-ghost' : 'badge-primary'}`}
                                            >
                                                {notification.read ? 'Lue' : 'Non lue'}
                                            </span>
                                            {notification.status && (
                                                <span className="badge badge-sm badge-outline">
                                                    {notification.status}
                                                </span>
                                            )}
                                        </div>
                                        <p className="mt-2 text-sm leading-6 text-base-content">
                                            {notification.message}
                                        </p>
                                        <p className="mt-2 flex items-center gap-1.5 text-xs text-base-content/55">
                                            <Clock3 size={13} />
                                            {formatDate(notification.createdAt)}
                                        </p>
                                    </div>

                                    <div className="flex items-start justify-end">
                                        {notification.read ? (
                                            <CheckCircle2 size={18} className="text-success" />
                                        ) : (
                                            <button
                                                type="button"
                                                className="btn btn-outline btn-primary btn-xs"
                                                disabled={updatingNotificationId === notification.id}
                                                onClick={() => markNotificationRead(notification.id)}
                                            >
                                                {updatingNotificationId === notification.id ? (
                                                    <span className="loading loading-spinner loading-xs" />
                                                ) : (
                                                    'Marquer comme lue'
                                                )}
                                            </button>
                                        )}
                                    </div>
                                </article>
                            ))}
                        </div>
                    )}
                </section>

                {total > PAGE_SIZE && (
                    <Pagination
                        current={page}
                        total={total}
                        pageSize={PAGE_SIZE}
                        onChange={setPage}
                    />
                )}
            </div>
        </MainLayout>
    );
};

export default NotificationsPage;

import { Head, Link, usePage, router } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';

function formatDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
    });
}

export default function SessionsIndex({ sessions, stats }) {
    const { props } = usePage();
    const hasAny = sessions.length > 0;

    const handleDelete = (sessionId) => {
        if (window.confirm('Are you sure you want to delete this session? This action cannot be undone.')) {
            router.delete(route('sessions.destroy', { session: sessionId }));
        }
    };

    return (
        <AppLayout>
            <Head title="Session history" />

            <div className="mx-auto max-w-4xl space-y-6">
                <header className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight text-gray-900">
                            Session history
                        </h1>
                        <p className="mt-1 text-sm text-gray-600">
                            Every topic you have started, with quiz results once you finish one.
                        </p>
                    </div>
                    <Link
                        href={route('topics.index')}
                        className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-transparent bg-indigo-600 px-3 py-1.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
                    >
                        Start a new session
                    </Link>
                </header>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <Stat label="Total sessions" value={stats.total} />
                    <Stat label="Completed" value={`${stats.completed} / ${stats.total}`} />
                    <Stat label="Topics covered" value={stats.topicsCovered} />
                </div>

                {props?.flash?.status && (
                    <div className="rounded-md border border-green-200 bg-green-50 p-3 text-sm font-medium text-green-700">
                        {props.flash.status}
                    </div>
                )}

                {props?.flash?.error && (
                    <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-700">
                        {props.flash.error}
                    </div>
                )}

                {hasAny ? (
                    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-200 text-sm">
                                <thead className="bg-gray-50 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                                    <tr>
                                        <th className="whitespace-nowrap px-4 py-3">Topic</th>
                                        <th className="whitespace-nowrap px-4 py-3">Started</th>
                                        <th className="whitespace-nowrap px-4 py-3">Status</th>
                                        <th className="whitespace-nowrap px-4 py-3 text-right">Score</th>
                                        <th className="whitespace-nowrap px-4 py-3" />
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200">
                                    {sessions.map((s) => (
                                        <tr key={s.id} className="hover:bg-gray-50">
                                            <td className="whitespace-nowrap px-4 py-3 font-medium text-gray-900">
                                                {s.topic}
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-3 text-gray-600">
                                                {formatDate(s.startedAt)}
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-3">
                                                {s.completed ? (
                                                    <span className="inline-flex rounded-full bg-green-100 px-2 py-0.5 text-xs font-semibold text-green-700">
                                                        Completed
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-700">
                                                        In progress
                                                    </span>
                                                )}
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-gray-800">
                                                {s.completed
                                                    ? `${s.score} / ${s.total}${
                                                          s.accuracy !== null
                                                              ? ` (${Math.round(s.accuracy * 100)}%)`
                                                              : ''
                                                      }`
                                                    : '—'}
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-3 text-right">
                                                <div className="flex items-center justify-end gap-3">
                                                    <Link
                                                        href={route('learn.show', { session: s.id })}
                                                        className="inline-flex min-h-[44px] items-center text-xs font-medium text-indigo-600 hover:text-indigo-800"
                                                    >
                                                        View lesson
                                                    </Link>
                                                    {s.completed && (
                                                        <Link
                                                            href={route('sessions.summary', { session: s.id })}
                                                            className="inline-flex min-h-[44px] items-center text-xs font-medium text-indigo-600 hover:text-indigo-800"
                                                        >
                                                            View summary
                                                        </Link>
                                                    )}
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDelete(s.id)}
                                                        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center text-xs font-medium text-red-600 hover:text-red-800 hover:cursor-pointer"
                                                    >
                                                        Delete
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                ) : (
                    <div className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center">
                        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
                            <svg
                                className="h-6 w-6"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                                strokeWidth={1.8}
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M12 6v6l4 2"
                                />
                                <circle cx="12" cy="12" r="9" />
                            </svg>
                        </div>
                        <h2 className="mt-4 text-base font-semibold text-gray-900">
                            No sessions yet
                        </h2>
                        <p className="mt-1 text-sm text-gray-600">
                            Start a topic and your sessions will show up here.
                        </p>
                        <Link
                            href={route('topics.index')}
                            className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-md border border-transparent bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
                        >
                            Pick a topic
                        </Link>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}

function Stat({ label, value }) {
    return (
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-medium uppercase tracking-wide text-gray-500">{label}</p>
            <p className="mt-1 text-xl font-semibold text-gray-900">{value}</p>
        </div>
    );
}

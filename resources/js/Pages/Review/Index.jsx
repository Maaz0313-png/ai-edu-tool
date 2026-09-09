import { Head, Link, router, usePage } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import { useState } from 'react';

export default function ReviewIndex({ items, stats }) {
    const { props } = usePage();
    const [reviewingId, setReviewingId] = useState(null);

    const handleReview = (itemId, correct) => {
        if (reviewingId) return;
        setReviewingId(itemId);

        router.post(route('review.review', { reviewItem: itemId }), { correct }, {
            onFinish: () => {
                setReviewingId(null);
                window.location.reload();
            },
        });
    };

    const hasItems = items.length > 0;

    return (
        <AppLayout>
            <Head title="Review" />

            <div className="mx-auto max-w-3xl space-y-6">
                <header className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                    <h1 className="text-2xl font-semibold tracking-tight text-gray-900">
                        Review
                    </h1>
                    <p className="mt-1 text-sm text-gray-600">
                        {stats.due_today} items due today. Review them to keep your knowledge fresh.
                    </p>
                </header>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <Stat label="Due today" value={String(stats.due_today)} />
                    <Stat label="Needs relearning" value={String(stats.needs_relearning)} />
                    <Stat label="Total items" value={String(stats.total)} />
                </div>

                {props?.flash?.status && (
                    <div className="rounded-md border border-green-200 bg-green-50 p-3 text-sm font-medium text-green-700">
                        {props.flash.status}
                    </div>
                )}

                {hasItems ? (
                    <div className="space-y-4">
                        {items.map((item) => (
                            <div key={item.id} className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                                <div className="flex items-start justify-between gap-3">
                                    <div>
                                        <h2 className="text-sm font-semibold text-gray-900">
                                            {item.topic}
                                        </h2>
                                        <p className="mt-1 text-xs text-gray-500">
                                            Interval: {item.interval_days} days | Repetitions: {item.repetitions} | Ease: {item.ease_factor.toFixed(2)}
                                        </p>
                                    </div>
                                    <span className="shrink-0 rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                                        Review
                                    </span>
                                </div>

                                <div className="mt-4 flex flex-wrap gap-3">
                                    <button
                                        type="button"
                                        onClick={() => handleReview(item.id, false)}
                                        disabled={reviewingId === item.id}
                                        className="inline-flex min-h-11 items-center justify-center rounded-md border border-transparent bg-red-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        {reviewingId === item.id ? 'Saving…' : 'Forgot'}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleReview(item.id, true)}
                                        disabled={reviewingId === item.id}
                                        className="inline-flex min-h-11 items-center justify-center rounded-md border border-transparent bg-green-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        {reviewingId === item.id ? 'Saving…' : 'Remembered'}
                                    </button>
                                </div>
                            </div>
                        ))}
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
                            All caught up
                        </h2>
                        <p className="mt-1 text-sm text-gray-600">
                            No items due for review right now. Keep learning!
                        </p>
                        <Link
                            href={route('topics.index')}
                            className="mt-4 inline-flex items-center justify-center rounded-md border border-transparent bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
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

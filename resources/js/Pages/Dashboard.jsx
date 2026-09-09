import { Head, Link, useForm, router } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import { useAuth } from '@/hooks/useAuth';
import { motion, useReducedMotion } from 'framer-motion';
import { useState } from 'react';
import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    BarChart,
    Bar,
} from 'recharts';
import Skeleton from '@/Components/Skeleton';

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

export default function Dashboard({ stats, recentSessions, accuracyByDay, topicBreakdown, topicProgress, recommendedTopics = [], needsPrivacyConsent = false }) {
    const { user } = useAuth();
    const hasSessions = (stats?.total ?? 0) > 0;
    const shouldReduceMotion = useReducedMotion();
    const isLoading = !stats || !recentSessions;
    const [privacyDismissed, setPrivacyDismissed] = useState(false);

    const acceptPrivacy = (e) => {
        e.preventDefault();
        router.post(route('dashboard.privacy.accept'), { consent: '1' }, {
            preserveScroll: true,
            onSuccess: () => setPrivacyDismissed(true),
        });
    };

    return (
        <AppLayout>
            <Head title="Dashboard" />

            <div className="space-y-6">
                {needsPrivacyConsent && !privacyDismissed && (
                    <motion.div
                        initial={shouldReduceMotion ? false : { opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="rounded-xl border border-blue-200 bg-blue-50 p-5 text-sm text-blue-900"
                    >
                        <p className="font-semibold">Privacy notice</p>
                        <p className="mt-1">
                            CogniPath stores your quiz answers, session history, and review schedule to adapt your study plan.
                            Lessons are AI-generated and can contain errors. No behavioral profiling is used.
                        </p>
                        <button
                            type="button"
                            onClick={acceptPrivacy}
                            className="mt-3 rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
                        >
                            I understand — continue
                        </button>
                    </motion.div>
                )}

                <div>
                    <h1 className="text-2xl font-semibold tracking-tight text-gray-900">
                        Welcome back{user?.name ? `, ${user.name}` : ''}.
                    </h1>
                    <p className="mt-1 text-sm text-gray-600">
                        CogniPath — adaptive lessons and spaced review.
                    </p>
                </div>

                {isLoading ? (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        {[1, 2, 3, 4].map((i) => (
                            <div key={i} className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                                <Skeleton className="h-3 w-16" />
                                <Skeleton className="mt-3 h-7 w-12" />
                            </div>
                        ))}
                    </div>
                ) : (
                    <motion.div
                        initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3 }}
                        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
                    >
                        <Stat
                            label="Sessions"
                            value={String(stats?.total ?? 0)}
                            hint={`${stats?.completed ?? 0} completed`}
                        />
                        <Stat
                            label="Topics covered"
                            value={String(stats?.topicsCovered ?? 0)}
                        />
                        <Stat label="Current streak" value={`${stats?.streak ?? 0} days`} />
                        <Stat
                            label="Learning style"
                            value={stats?.learningStyle ?? 'Not profiled yet'}
                        />
                    </motion.div>
                )}

                {hasSessions ? (
                    <>
                        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                            <motion.div
                                initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.35, delay: 0.1 }}
                                className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
                            >
                                <h2 className="text-sm font-semibold text-gray-900">Accuracy trend</h2>
                                <p className="text-xs text-gray-500">Last 14 days</p>
                                {isLoading ? (
                                    <Skeleton className="mt-4 h-56 w-full" />
                                ) : (
                                    <div className="mt-4 h-56">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <LineChart data={accuracyByDay}>
                                                <CartesianGrid strokeDasharray="3 3" />
                                                <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                                                <YAxis domain={[0, 1]} tickFormatter={(v) => `${Math.round(v * 100)}%`} tick={{ fontSize: 12 }} />
                                                <Tooltip formatter={(value) => `${Math.round(value * 100)}%`} />
                                                <Line type="monotone" dataKey="accuracy" stroke="#4f46e5" strokeWidth={2} dot={false} />
                                            </LineChart>
                                        </ResponsiveContainer>
                                    </div>
                                )}
                            </motion.div>

                            <motion.div
                                initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.35, delay: 0.2 }}
                                className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
                            >
                                <h2 className="text-sm font-semibold text-gray-900">Topic breakdown</h2>
                                <p className="text-xs text-gray-500">Accuracy by topic</p>
                                {isLoading ? (
                                    <Skeleton className="mt-4 h-56 w-full" />
                                ) : (
                                    <div className="mt-4 h-56">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <BarChart data={topicBreakdown}>
                                                <CartesianGrid strokeDasharray="3 3" />
                                                <XAxis dataKey="topic" tick={{ fontSize: 12 }} />
                                                <YAxis domain={[0, 1]} tickFormatter={(v) => `${Math.round(v * 100)}%`} tick={{ fontSize: 12 }} />
                                                <Tooltip formatter={(value) => `${Math.round(value * 100)}%`} />
                                                <Bar dataKey="accuracy" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                                            </BarChart>
                                        </ResponsiveContainer>
                                    </div>
                                )}
                            </motion.div>
                        </div>

                        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                            <motion.div
                                initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.35, delay: 0.3 }}
                                className="rounded-xl border border-gray-200 bg-white shadow-sm"
                            >
                                <div className="flex items-center justify-between border-b border-gray-200 px-5 py-3">
                                    <h2 className="text-sm font-semibold text-gray-900">Recent sessions</h2>
                                    <Link
                                        href={route('sessions.index')}
                                        className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
                                    >
                                        View all
                                    </Link>
                                </div>
                                {isLoading ? (
                                    <div className="divide-y divide-gray-200">
                                        {[1, 2, 3].map((i) => (
                                            <div key={i} className="px-5 py-3">
                                                <Skeleton className="h-4 w-32" />
                                                <Skeleton className="mt-2 h-3 w-20" />
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <ul className="divide-y divide-gray-200">
                                        {recentSessions.map((s) => (
                                            <li
                                                key={s.id}
                                                className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-sm"
                                            >
                                                <div className="min-w-0">
                                                    <p className="truncate font-medium text-gray-900">{s.topic}</p>
                                                    <p className="text-xs text-gray-500">{formatDate(s.startedAt)}</p>
                                                </div>
                                                <div className="flex items-center gap-3">
                                                    {s.completed ? (
                                                        <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-semibold text-green-700">
                                                            {s.score} / {s.total}
                                                        </span>
                                                    ) : (
                                                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-700">
                                                            In progress
                                                        </span>
                                                    )}
                                                    <Link
                                                        href={route('learn.show', { session: s.id })}
                                                        className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
                                                    >
                                                        Open
                                                    </Link>
                                                </div>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </motion.div>

                            <motion.div
                                initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.35, delay: 0.4 }}
                                className="rounded-xl border border-gray-200 bg-white shadow-sm"
                            >
                                <div className="border-b border-gray-200 px-5 py-3">
                                    <h2 className="text-sm font-semibold text-gray-900">Topic progress</h2>
                                    <p className="text-xs text-gray-500">Difficulty & accuracy</p>
                                </div>
                                {isLoading ? (
                                    <div className="divide-y divide-gray-200">
                                        {[1, 2, 3].map((i) => (
                                            <div key={i} className="px-5 py-3">
                                                <Skeleton className="h-4 w-32" />
                                                <Skeleton className="mt-2 h-3 w-48" />
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <ul className="divide-y divide-gray-200">
                                        {topicProgress.map((t, i) => (
                                            <li key={i} className="px-5 py-3 text-sm">
                                                <div className="flex items-center justify-between">
                                                    <p className="font-medium text-gray-900">{t.topic}</p>
                                                    <span className="text-xs text-gray-500">Streak: {t.current_streak}</span>
                                                </div>
                                                <div className="mt-1 flex items-center gap-4 text-xs text-gray-600">
                                                    <span>Difficulty: {Math.round(t.difficulty * 100)}%</span>
                                                    <span>Accuracy: {Math.round(t.accuracy * 100)}%</span>
                                                    <span>Attempts: {t.attempts}</span>
                                                </div>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </motion.div>
                        </div>

                        {recommendedTopics.length > 0 && (
                            <motion.div
                                initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.35, delay: 0.5 }}
                                className="rounded-xl border border-gray-200 bg-white shadow-sm"
                            >
                                <div className="border-b border-gray-200 px-5 py-3">
                                    <h2 className="text-sm font-semibold text-gray-900">Recommended for you</h2>
                                    <p className="text-xs text-gray-500">Based on your progress and review schedule</p>
                                </div>
                                <ul className="divide-y divide-gray-200">
                                    {recommendedTopics.map((t, i) => (
                                        <li key={i} className="px-5 py-3 text-sm">
                                            <div className="flex items-center justify-between">
                                                <p className="font-medium text-gray-900">{t.name}</p>
                                                <span className="text-xs text-gray-500">
                                                    {t.reason === 'needs_practice' ? 'Weak area' :
                                                     t.reason === 'review_due' ? 'Review due' :
                                                     t.reason === 'new' ? 'New topic' : 'Suggested'}
                                                </span>
                                            </div>
                                            {t.accuracy !== undefined && (
                                                <div className="mt-1 text-xs text-gray-600">
                                                    Accuracy: {Math.round(t.accuracy * 100)}%
                                                </div>
                                            )}
                                        </li>
                                    ))}
                                </ul>
                            </motion.div>
                        )}
                    </>
                ) : (
                    <motion.div
                        initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.3 }}
                        className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center"
                    >
                        <p className="text-sm font-medium text-gray-900">Ready to learn something new?</p>
                        <p className="mt-1 text-sm text-gray-600">
                            Pick any topic — CogniPath will generate an adaptive lesson in seconds.
                        </p>
                        <Link
                            href={route('topics.index')}
                            className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-md border border-transparent bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
                        >
                            Start a new session
                        </Link>
                    </motion.div>
                )}
            </div>
        </AppLayout>
    );
}

function Stat({ label, value, hint }) {
    const shouldReduceMotion = useReducedMotion();

    return (
        <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
        >
            <p className="text-xs font-medium uppercase tracking-wide text-gray-500">{label}</p>
            <motion.p
                initial={shouldReduceMotion ? false : { scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.35, delay: 0.1 }}
                className="mt-1 text-xl font-semibold text-gray-900"
            >
                {value}
            </motion.p>
            {hint && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
        </motion.div>
    );
}

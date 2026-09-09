import { Head, Link, usePage, router } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import { motion, useReducedMotion } from 'framer-motion';
import { useState, useCallback } from 'react';

export default function SessionSummary({
    session: {
        id,
        topic,
        timeSpentLabel,
        score,
        total,
        accuracy,
        dominantStyle,
        difficulty,
        weakAreas,
        nextTopic,
        allCorrect,
        allWrong,
        tooShort,
    },
}) {
    const shouldReduceMotion = useReducedMotion();
    const [copied, setCopied] = useState(false);

    const accuracyPercent = accuracy !== null ? Math.round(accuracy * 100) : 0;

    const shareText = [
        `CogniPath — ${topic}`,
        `Score: ${score}/${total} (${accuracyPercent}%)`,
        `Style: ${dominantStyle}`,
        `Difficulty: ${Math.round(difficulty * 100)}%`,
        `Time: ${timeSpentLabel}`,
        ...(weakAreas.length > 0 ? ['Review:', ...weakAreas.map((w) => `- ${w}`)] : []),
    ].join('\n');

    const handleCopy = useCallback(async () => {
        try {
            await navigator.clipboard.writeText(shareText);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            // clipboard unavailable — silent fallback
        }
    }, [shareText]);

    const masteredVariants = {
        hidden: { scale: 0.8, opacity: 0 },
        visible: {
            scale: [1, 1.1, 1],
            opacity: 1,
            transition: { duration: 0.6, ease: 'easeOut' },
        },
    };

    return (
        <AppLayout>
            <Head title={`Session summary — ${topic}`} />

            <div className="mx-auto max-w-2xl space-y-6">
                <motion.header
                    initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35 }}
                    className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm"
                >
                    <div className="flex items-start justify-between gap-4">
                        <div>
                            <p className="text-xs font-medium uppercase tracking-wide text-indigo-600">
                                Session complete
                            </p>
                            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-gray-900">
                                {tooShort ? 'Nice try!' : allCorrect ? 'Mastered!' : allWrong ? 'Keep going!' : 'Great work!'}
                            </h1>
                            <p className="mt-1 text-sm text-gray-600">{topic}</p>
                        </div>
                        {allCorrect && !shouldReduceMotion && (
                            <motion.div
                                variants={masteredVariants}
                                initial="hidden"
                                animate="visible"
                                className="shrink-0 rounded-full bg-green-100 px-3 py-1 text-sm font-semibold text-green-700"
                            >
                                Mastered!
                            </motion.div>
                        )}
                    </div>
                </motion.header>

                {tooShort && (
                    <motion.div
                        initial={shouldReduceMotion ? false : { opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800"
                    >
                        <p className="font-medium">This session was pretty short.</p>
                        <p className="mt-1">
                            Spend a bit more time on the lesson and quiz to get a useful summary.
                        </p>
                    </motion.div>
                )}

                {allWrong && !tooShort && (
                    <motion.div
                        initial={shouldReduceMotion ? false : { opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="rounded-md border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800"
                    >
                        <p className="font-medium">Don&apos;t worry — every expert was once a beginner.</p>
                        <p className="mt-1">
                            Try an easier topic or review the lesson again before retrying the quiz.
                        </p>
                    </motion.div>
                )}

                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                    <StatCard
                        label="Time spent"
                        value={timeSpentLabel}
                        delay={0.05}
                        shouldReduceMotion={shouldReduceMotion}
                    />
                    <StatCard
                        label="Score"
                        value={`${score} / ${total}`}
                        sub={accuracyPercent + '%'}
                        delay={0.1}
                        shouldReduceMotion={shouldReduceMotion}
                    />
                    <StatCard
                        label="Style detected"
                        value={dominantStyle}
                        delay={0.15}
                        shouldReduceMotion={shouldReduceMotion}
                    />
                    <StatCard
                        label="Difficulty"
                        value={Math.round(difficulty * 100) + '%'}
                        delay={0.2}
                        shouldReduceMotion={shouldReduceMotion}
                    />
                </div>

                {weakAreas.length > 0 && (
                    <motion.section
                        initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.35, delay: 0.25 }}
                        className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm"
                    >
                        <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
                            What to review next
                        </h2>
                        <ul className="mt-3 space-y-2">
                            {weakAreas.map((area, i) => (
                                <motion.li
                                    key={i}
                                    initial={shouldReduceMotion ? false : { opacity: 0, x: -6 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ duration: 0.3, delay: 0.3 + i * 0.05 }}
                                    className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800"
                                >
                                    <span className="mt-0.5 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                                    {area}
                                </motion.li>
                            ))}
                        </ul>
                    </motion.section>
                )}

                <motion.section
                    initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, delay: 0.3 }}
                    className="rounded-xl border border-dashed border-gray-300 bg-white p-6 shadow-sm"
                >
                    <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
                        Keep learning
                    </h2>
                    <p className="mt-2 text-sm text-gray-600">
                        Ready for another challenge? Try <span className="font-semibold text-gray-900">{nextTopic}</span> next.
                    </p>
                    <div className="mt-4 flex flex-wrap gap-3">
                        <Link
                            href={route('topics.index')}
                            className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-transparent bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
                        >
                            Pick a topic
                        </Link>
                        <Link
                            href={route('sessions.index')}
                            className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                        >
                            View all sessions
                        </Link>
                    </div>
                </motion.section>

                <div className="flex items-center justify-between gap-3">
                    <button
                        type="button"
                        onClick={handleCopy}
                        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                    >
                        {copied ? 'Copied!' : 'Copy summary'}
                    </button>
                    <Link
                        href={route('sessions.index')}
                        className="text-sm font-medium text-indigo-600 hover:text-indigo-800"
                    >
                        Back to session history
                    </Link>
                </div>
            </div>
        </AppLayout>
    );
}

function StatCard({ label, value, sub, delay, shouldReduceMotion }) {
    return (
        <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay }}
            className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
        >
            <p className="text-xs font-medium uppercase tracking-wide text-gray-500">{label}</p>
            <p className="mt-1 text-xl font-semibold text-gray-900">{value}</p>
            {sub && <p className="mt-0.5 text-xs text-gray-500">{sub}</p>}
        </motion.div>
    );
}

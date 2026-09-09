import { Head, Link, router } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { SanitizedHtml, sanitizeHtml } from '@/Components/SanitizedHtml';

export default function LearnShow({ session, content, meta }) {
    const [expanded, setExpanded] = useState(false);
    const regenerating = router.isProcessing?.() ?? false;
    const shouldReduceMotion = useReducedMotion();

    const sectionVariants = {
        initial: { opacity: 0, y: 10 },
        animate: {
            opacity: 1,
            y: 0,
            transition: { duration: 0.35 },
        },
    };

    const onRegenerate = () => {
        if (regenerating) return;
        router.post(
            route('learn.regenerate', { session: session.id }),
            {},
            {
                preserveScroll: true,
            },
        );
    };

    const toggleExpanded = () => {
        setExpanded((value) => !value);
    };

    const isFallback = meta.model === 'fallback';
    const longExplanation = (content.explanation ?? '').length > 1200;
    const preview = longExplanation && !expanded
        ? content.explanation.slice(0, 1200).trimEnd() + '…'
        : content.explanation ?? '';

    return (
        <AppLayout>
            <Head title={content.title} />

            <div className="mx-auto max-w-3xl space-y-6">
                {meta.error && (
                    <motion.div
                        initial={shouldReduceMotion ? false : { opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800"
                    >
                        <p className="font-medium">Heads up — the AI tutor had trouble.</p>
                        <p className="mt-1 text-xs">{meta.error}</p>
                        <button
                            type="button"
                            onClick={onRegenerate}
                            disabled={regenerating}
                            className="mt-3 rounded-md bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-amber-700 disabled:opacity-50"
                        >
                            {regenerating ? 'Retrying…' : 'Try again'}
                        </button>
                    </motion.div>
                )}

                <motion.div
                    initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-xs text-blue-800"
                >
                    <p className="font-semibold">About this lesson</p>
                    <p className="mt-1">
                        This content is AI-generated for learning purposes and may contain inaccuracies.
                        It is not a substitute for trusted sources, and no behavioral profiling is used.
                        Your quiz results and review schedule are based only on your demonstrated performance.
                    </p>
                </motion.div>

                <motion.header
                    initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35 }}
                    className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm"
                >
                    <div className="flex items-start justify-between gap-4">
                        <div>
                            <p className="text-xs font-medium uppercase tracking-wide text-indigo-600">
                                Adaptive lesson
                            </p>
                            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-gray-900">
                                {content.title}
                            </h1>
                            <p className="mt-2 text-sm text-gray-600">{content.summary}</p>
                        </div>
                        <span className="shrink-0 rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-600">
                            {meta.cached ? 'cached' : meta.model.split('/').pop()}
                        </span>
                    </div>
                </motion.header>

                <motion.section
                    initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, delay: 0.1 }}
                    className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm"
                >
                    <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
                        Key points
                    </h2>
                    <ul className="mt-3 space-y-2 text-sm text-gray-800">
                        {content.keyPoints.map((kp, i) => (
                            <motion.li
                                key={i}
                                initial={shouldReduceMotion ? false : { opacity: 0, x: -8 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ duration: 0.3, delay: 0.15 + i * 0.05 }}
                                className="flex items-start gap-2"
                            >
                                <span className="mt-1 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
                                <SanitizedHtml html={kp} as="span" />
                            </motion.li>
                        ))}
                    </ul>
                </motion.section>

                <motion.section
                    initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, delay: 0.2 }}
                    className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm"
                >
                    <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
                        Explanation
                    </h2>
                    <SanitizedHtml
                        html={preview}
                        className="prose prose-sm mt-3 max-w-none whitespace-pre-line text-gray-800"
                    />
                    {longExplanation && (
                        <motion.button
                            whileHover={shouldReduceMotion ? {} : { scale: 1.02 }}
                            whileTap={shouldReduceMotion ? {} : { scale: 0.98 }}
                            type="button"
                            onClick={toggleExpanded}
                            className="mt-3 text-sm font-medium text-indigo-600 hover:text-indigo-800"
                        >
                            {expanded ? 'Show less' : 'Read more'}
                        </motion.button>
                    )}
                </motion.section>

                {content.examples?.length > 0 && (
                    <motion.section
                        initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.35, delay: 0.3 }}
                        className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm"
                    >
                        <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
                            Examples
                        </h2>
                        <div className="mt-3 space-y-3">
                            {content.examples.map((ex, i) => (
                                <motion.div
                                    key={i}
                                    initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ duration: 0.3, delay: 0.35 + i * 0.05 }}
                                    className="rounded-md border border-gray-200 bg-gray-50 p-3"
                                >
                                    {ex.label && (
                                        <SanitizedHtml
                                            html={ex.label}
                                            as="p"
                                            className="text-sm font-medium text-gray-900"
                                        />
                                    )}
                                    {ex.body && (
                                        <SanitizedHtml
                                            html={ex.body}
                                            as="div"
                                            className="mt-1 whitespace-pre-line text-sm text-gray-700"
                                        />
                                    )}
                                </motion.div>
                            ))}
                        </div>
                    </motion.section>
                )}

                    <div className="flex flex-col items-stretch justify-between gap-3 rounded-xl border border-dashed border-gray-300 bg-white p-4 text-sm sm:flex-row sm:items-center">
                        <p className="text-gray-600">
                            Ready to test what you just learned?
                        </p>
                        <div className="flex flex-wrap gap-2">
                            <button
                                type="button"
                                onClick={onRegenerate}
                                disabled={regenerating}
                                className="inline-flex min-h-11 items-center justify-center rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                            >
                                {regenerating ? 'Regenerating…' : 'Regenerate'}
                            </button>
                            <Link
                                href={route('quiz.show', { session: session.id })}
                                className="inline-flex min-h-11 items-center justify-center rounded-md border border-transparent bg-indigo-600 px-3 py-1.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
                            >
                                Start quiz
                            </Link>
                        </div>
                    </div>

                <div className="flex items-center justify-between gap-3 text-xs text-gray-500">
                    <Link
                        href={route('sessions.index')}
                        className="font-medium text-indigo-600 hover:text-indigo-800"
                    >
                        View all sessions →
                    </Link>
                    <span>
                        Quiz difficulty is based on your completed checks.
                    </span>
                </div>

                {isFallback && (
                    <p className="text-center text-xs text-gray-500">
                        Showing cached placeholder content — press regenerate above to try again.
                    </p>
                )}
            </div>
        </AppLayout>
    );
}

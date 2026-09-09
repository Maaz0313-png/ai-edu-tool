import { Head, Link, router, usePage } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

export default function QuizShow({ session, questions, isGenerated, submitted = false, score = 0, total = 0, results = [], error }) {
    const { props } = usePage();
    const [answers, setAnswers] = useState(() => questions.map((q) => q.type === 'short_answer' ? '' : -1));
    const [submitting, setSubmitting] = useState(false);
    const [generating, setGenerating] = useState(false);
    const [hintFor, setHintFor] = useState(null);
    const shouldReduceMotion = useReducedMotion();

    const displayError = error || props?.flash?.error;

    const pick = (questionIndex, optionIndex) => {
        if (submitted) return;
        setAnswers((prev) => {
            const next = [...prev];
            next[questionIndex] = optionIndex;
            return next;
        });
    };

    const typeAnswer = (questionIndex, value) => {
        if (submitted) return;
        setAnswers((prev) => {
            const next = [...prev];
            next[questionIndex] = value;
            return next;
        });
    };

    const allAnswered = questions.every((q, i) => {
        if (q.type === 'short_answer') return String(answers[i] ?? '').trim().length > 0;
        return answers[i] >= 0;
    });

    const handleSubmit = (e) => {
        e?.preventDefault?.();
        if (submitted || submitting || !allAnswered) {
            return;
        }

        setSubmitting(true);

        router.post(
            route('quiz.submit', { session: session.id }),
            { answers },
            {
                preserveScroll: false,
                onFinish: () => {
                    setSubmitting(false);
                },
            },
        );
    };

    const handleGenerate = () => {
        setGenerating(true);

        router.post(
            route('quiz.generate', { session: session.id }),
            {},
            {
                onFinish: () => setGenerating(false),
            },
        );
    };

    const getResult = (index) => {
        if (!submitted || index >= results.length) return null;
        return results[index];
    };

    const isCorrect = (index) => getResult(index)?.isCorrect ?? false;

    const correctCount = submitted ? score : 0;
    const totalQuestions = questions.length;

    return (
        <AppLayout>
            <Head title={`Quiz: ${session.topic}`} />

            <div className="mx-auto max-w-3xl space-y-6">
                <header className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                    <div className="flex items-center justify-between gap-3">
                        <div>
                            <p className="text-xs font-medium uppercase tracking-wide text-indigo-600">
                                Quick check
                            </p>
                            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-gray-900">
                                {session.topic}
                            </h1>
                            <p className="mt-2 text-sm text-gray-600">
                                {totalQuestions} short questions. Answer all to submit.
                                {isGenerated && (
                                    <span className="ml-2 rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                                        Adaptive
                                    </span>
                                )}
                            </p>
                        </div>
                        {!submitted && (
                            <button
                                type="button"
                                onClick={handleGenerate}
                                disabled={generating}
                                className="inline-flex min-h-11 items-center justify-center rounded-md border border-indigo-200 bg-indigo-50 px-3 py-2 text-sm font-medium text-indigo-700 transition hover:bg-indigo-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {generating ? 'Generating…' : 'Generate adaptive quiz'}
                            </button>
                        )}
                    </div>
                </header>

                {displayError && (
                    <motion.div
                        initial={shouldReduceMotion ? false : { opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="rounded-xl border border-red-200 bg-red-50 p-6 shadow-sm"
                    >
                        <h2 className="text-base font-semibold text-red-900">Couldn't load this quiz</h2>
                        <p className="mt-1 text-sm text-red-800">{displayError}</p>
                        <button
                            type="button"
                            onClick={handleGenerate}
                            disabled={generating}
                            className="mt-3 inline-flex min-h-11 items-center justify-center rounded-md border border-transparent bg-red-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {generating ? 'Retrying…' : 'Try generating again'}
                        </button>
                    </motion.div>
                )}

                {submitted && (
                    <div className={
                        'rounded-xl border p-6 shadow-sm ' +
                        (correctCount === totalQuestions
                            ? 'border-green-200 bg-green-50'
                            : 'border-gray-200 bg-white')
                    }>
                        <h2 className="text-base font-semibold text-gray-900">
                            You scored {correctCount} / {totalQuestions}
                        </h2>
                        <p className="mt-1 text-sm text-gray-600">
                            {correctCount === totalQuestions
                                ? 'Perfect score! Adaptive difficulty adjusts based on your performance.'
                                : 'Saved to your session history. Review the explanations below and keep learning.'}
                        </p>
                        <Link
                            href={route('sessions.summary', { session: session.id })}
                            className="mt-3 inline-flex min-h-11 items-center justify-center rounded-md border border-transparent bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
                        >
                            View session summary
                        </Link>
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    {questions.map((q, qi) => {
                        const picked = answers[qi];
                        const wasCorrect = isCorrect(qi);
                        const result = getResult(qi);
                        const cardVariants = {
                            initial: { opacity: 0, y: 12 },
                            animate: {
                                opacity: 1,
                                y: 0,
                                transition: { duration: 0.3, delay: qi * 0.05 },
                            },
                            correct: {
                                backgroundColor: ['#ffffff', '#dcfce7', '#ffffff'],
                                transition: { duration: 0.6 },
                            },
                            incorrect: {
                                x: [0, -6, 6, -4, 4, -2, 2, 0],
                                transition: { duration: 0.5 },
                            },
                        };
                        return (
                            <motion.section
                                key={qi}
                                initial={shouldReduceMotion ? 'animate' : 'initial'}
                                animate={
                                    shouldReduceMotion
                                        ? 'animate'
                                        : submitted
                                            ? wasCorrect
                                                ? 'correct'
                                                : 'incorrect'
                                            : 'animate'
                                }
                                variants={shouldReduceMotion ? {} : cardVariants}
                                className={
                                    'rounded-xl border p-6 shadow-sm ' +
                                    (submitted && !wasCorrect
                                        ? 'border-red-200 bg-red-50'
                                        : submitted && wasCorrect
                                            ? 'border-green-200 bg-green-50'
                                            : 'border-gray-200 bg-white')
                                }
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <h2 className="text-sm font-semibold text-gray-900">
                                        <span className="mr-2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-indigo-100 text-xs font-semibold text-indigo-700">
                                            {qi + 1}
                                        </span>
                                        {q.question}
                                    </h2>
                                    <span className="shrink-0 rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-gray-500">
                                        {q.type === 'true_false' ? 'True / False' : q.type === 'short_answer' ? 'Short answer' : 'Multiple choice'}
                                    </span>
                                </div>

                                <div className="mt-4 space-y-2">
                                    {q.type === 'short_answer' ? (
                                        <input
                                            type="text"
                                            value={picked ?? ''}
                                            onChange={(e) => typeAnswer(qi, e.target.value)}
                                            disabled={submitted || submitting}
                                            placeholder="Type your answer…"
                                            className={
                                                'w-full rounded-md border px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-gray-50 ' +
                                                (submitted && !wasCorrect
                                                    ? 'border-red-300 bg-red-50 text-red-900 focus:border-red-500 focus:ring-red-500'
                                                    : submitted && wasCorrect
                                                        ? 'border-green-300 bg-green-50 text-green-900 focus:border-green-500 focus:ring-green-500'
                                                        : 'border-gray-300 focus:border-indigo-500 focus:ring-indigo-500')
                                            }
                                        />
                                    ) : (
                                        q.options.map((opt, oi) => {
                                            const selected = picked === oi;
                                            const isCorrectOption = submitted && result?.correctAnswer === opt;

                                            return (
                                                <label
                                                    key={oi}
                                                    className={
                                                        'flex cursor-pointer items-start gap-3 rounded-md border p-3 text-sm transition ' +
                                                        (submitted && isCorrectOption
                                                            ? 'border-green-500 bg-green-50 text-green-900'
                                                            : submitted && selected && !isCorrectOption
                                                                ? 'border-red-500 bg-red-50 text-red-900'
                                                                : selected
                                                                    ? 'border-indigo-500 bg-indigo-50 text-indigo-900'
                                                                    : 'border-gray-200 bg-white text-gray-800 hover:border-indigo-300 hover:bg-indigo-50/50')
                                                    }
                                                >
                                                    <input
                                                        type="radio"
                                                        name={`q-${qi}`}
                                                        value={oi}
                                                        checked={selected}
                                                        onChange={() => pick(qi, oi)}
                                                        disabled={submitted || submitting}
                                                        className="mt-0.5 h-4 w-4 border-gray-300 text-indigo-600 focus:ring-indigo-500"
                                                    />
                                                    <span>{opt}</span>
                                                </label>
                                            );
                                        })
                                    )}
                                </div>

                                {!submitted && q.hint && (
                                    <div className="mt-3">
                                        <button
                                            type="button"
                                            onClick={() => setHintFor(hintFor === qi ? null : qi)}
                                            className="text-sm font-medium text-indigo-700 underline hover:text-indigo-900"
                                        >
                                            {hintFor === qi ? 'Hide hint' : 'Need a hint?'}
                                        </button>
                                        {hintFor === qi && (
                                            <p className="mt-2 rounded-md bg-indigo-50 p-3 text-sm text-indigo-900">{q.hint}</p>
                                        )}
                                    </div>
                                )}

                                {submitted && !wasCorrect && (
                                    <div className="mt-3 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                                        <p className="font-semibold">Correct answer: {result?.correctAnswer}</p>
                                        {result?.explanation && <p className="mt-1 text-amber-700">{result.explanation}</p>}
                                    </div>
                                )}

                                {submitted && wasCorrect && result?.explanation && (
                                    <div className="mt-3 rounded-md border border-green-200 bg-green-50 p-3 text-sm text-green-800">
                                        <p className="font-semibold">Correct</p>
                                        <p className="mt-1 text-green-700">{result.explanation}</p>
                                    </div>
                                )}
                            </motion.section>
                        );
                    })}

                    {!submitted && (
                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-gray-300 bg-white p-4 text-sm">
                            <p className="text-gray-600">
                                {allAnswered
                                    ? 'Ready to submit — your answers will be scored and added to your session history.'
                                    : 'Answer every question to enable submit.'}
                            </p>
                            <button
                                type="submit"
                                disabled={!allAnswered || submitting}
                                className="inline-flex min-h-11 items-center justify-center rounded-md border border-transparent bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {submitting ? 'Submitting…' : 'Submit answers'}
                            </button>
                        </div>
                    )}
                </form>

                {props?.flash?.status && !submitted && (
                    <p className="text-center text-xs text-gray-500">{props.flash.status}</p>
                )}
            </div>
        </AppLayout>
    );
}

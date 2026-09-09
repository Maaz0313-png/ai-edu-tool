import { Head, Link } from '@inertiajs/react';

export default function Home({ name }) {
    return (
        <>
            <Head title={name} />

            <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50">
                <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6 lg:px-8">
                    <Link href="/" className="flex items-center gap-2">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
                            <span className="text-base font-bold">C</span>
                        </div>
                        <span className="text-lg font-semibold tracking-tight text-gray-900">
                            {name}
                        </span>
                    </Link>
                    <nav className="flex items-center gap-2">
                        <Link
                            href={route('login')}
                            className="rounded-md px-3 py-2 text-sm font-medium text-gray-700 transition hover:text-gray-900"
                        >
                            Sign in
                        </Link>
                        <Link
                            href={route('register')}
                            className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                        >
                            Get started
                        </Link>
                    </nav>
                </header>

                <main className="mx-auto max-w-6xl px-6 pb-24 pt-12 lg:px-8 lg:pt-20">
                    <div className="grid items-center gap-16 lg:grid-cols-2">
                        <div>
                            <span className="inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-indigo-50 px-4 py-1.5 text-xs font-medium text-indigo-700">
                                <span className="h-1.5 w-1.5 rounded-full bg-indigo-600" />
                                Guided learning with AI support
                            </span>

                            <h1 className="mt-6 text-4xl font-semibold tracking-tight text-gray-900 sm:text-5xl lg:text-6xl">
                                The tutor that helps you{' '}
                                <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">
                                    learn by doing.
                                </span>
                            </h1>

                            <p className="mt-6 max-w-xl text-lg leading-relaxed text-gray-600">
                                Pick any topic. CogniPath generates a personalized lesson,
                                adapts the format to match your style, and quizzes you at exactly
                                the right difficulty — all in your browser.
                            </p>

                            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                                <Link
                                    href={route('register')}
                                    className="inline-flex items-center justify-center rounded-md bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                                >
                                    Start learning free
                                    <svg
                                        className="ml-2 h-4 w-4"
                                        viewBox="0 0 20 20"
                                        fill="currentColor"
                                        aria-hidden="true"
                                    >
                                        <path
                                            fillRule="evenodd"
                                            d="M3 10a.75.75 0 01.75-.75h10.638L10.23 5.29a.75.75 0 111.04-1.08l5.5 5.25a.75.75 0 010 1.08l-5.5 5.25a.75.75 0 11-1.04-1.08l4.158-3.96H3.75A.75.75 0 013 10z"
                                            clipRule="evenodd"
                                        />
                                    </svg>
                                </Link>
                                <Link
                                    href={route('login')}
                                    className="inline-flex items-center justify-center rounded-md border border-gray-300 bg-white px-5 py-3 text-sm font-semibold text-gray-800 shadow-sm transition hover:bg-gray-50"
                                >
                                    I already have an account
                                </Link>
                            </div>

                            <dl className="mt-10 grid grid-cols-3 gap-6 border-t border-gray-200 pt-8">
                                <div>
                                    <dt className="text-sm font-medium text-gray-500">Learning styles</dt>
                                    <dd className="mt-1 font-semibold text-gray-900">Visual · Auditory · Reading · Kinesthetic</dd>
                                </div>
                                <div>
                                    <dt className="text-sm font-medium text-gray-500">Difficulty</dt>
                                    <dd className="mt-1 font-semibold text-gray-900">Adapts per question</dd>
                                </div>
                                <div>
                                    <dt className="text-sm font-medium text-gray-500">Pricing</dt>
                                    <dd className="mt-1 font-semibold text-gray-900">Free, forever</dd>
                                </div>
                            </dl>
                        </div>

                        <div className="relative">
                            <div className="absolute -inset-6 rounded-3xl bg-gradient-to-br from-indigo-200/40 to-violet-200/40 blur-2xl" aria-hidden="true" />
                            <div className="relative rounded-2xl border border-gray-200 bg-white p-6 shadow-xl shadow-indigo-100/60 sm:p-8">
                                <div className="flex items-center justify-between">
                                    <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
                                        ● Live preview
                                    </span>
                                    <span className="text-xs font-medium text-gray-400">
                                        Model · poolside/laguna
                                    </span>
                                </div>

                                <p className="mt-5 text-xs font-medium uppercase tracking-wide text-indigo-600">
                                    Adaptive lesson
                                </p>
                                <h3 className="mt-1 text-xl font-semibold tracking-tight text-gray-900">
                                    Photosynthesis
                                </h3>
                                <p className="mt-2 text-sm leading-relaxed text-gray-600">
                                    How plants turn sunlight into the energy that powers almost every
                                    ecosystem on Earth — explained for the way your brain likes to read.
                                </p>

                                <div className="mt-5 space-y-2">
                                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                                        Key points
                                    </p>
                                    {[
                                        'Chlorophyll absorbs red & blue light',
                                        'CO₂ + H₂O → glucose + oxygen',
                                        'Two stages: light reactions + Calvin cycle',
                                    ].map((kp) => (
                                        <div key={kp} className="flex items-start gap-2">
                                            <span className="mt-1.5 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
                                            <span className="text-sm text-gray-800">{kp}</span>
                                        </div>
                                    ))}
                                </div>

                                <div className="mt-6 flex items-center justify-between border-t border-gray-100 pt-5">
                                    <div className="flex items-center gap-2">
                                        <div className="flex -space-x-1">
                                            {['bg-indigo-500', 'bg-emerald-500', 'bg-amber-500'].map((c, i) => (
                                                <span
                                                    key={i}
                                                    className={`h-6 w-6 rounded-full border-2 border-white ${c}`}
                                                    aria-hidden="true"
                                                />
                                            ))}
                                        </div>
                                        <span className="text-xs text-gray-500">
                                            3 quiz questions ready
                                        </span>
                                    </div>
                                    <span className="text-xs font-medium text-indigo-600">
                                        Start →
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <section className="mt-24">
                        <div className="grid gap-6 sm:grid-cols-3">
                            {[
                                {
                                    title: 'Learner-controlled support',
                                    body: 'We watch how you read, scroll, and click — then serve lessons in the format you absorb fastest.',
                                    icon: (
                                        <path d="M12 4.5C7 4.5 2.7 7.6 1 12c1.7 4.4 6 7.5 11 7.5s9.3-3.1 11-7.5C21.3 7.6 17 4.5 12 4.5zM12 17a5 5 0 110-10 5 5 0 010 10zm0-8a3 3 0 100 6 3 3 0 000-6z" />
                                    ),
                                },
                                {
                                    title: 'Adapts to performance',
                                    body: 'Get a question right and difficulty climbs. Get it wrong and the next explanation gets friendlier.',
                                    icon: (
                                        <path d="M3 3h8v8H3V3zm10 0h8v8h-8V3zM3 13h8v8H3v-8zm10 4a3 3 0 110 6 3 3 0 010-6z" />
                                    ),
                                },
                                {
                                    title: 'Spaced review',
                                    body: 'Topics you finish come back at the right moment, so what you learn actually sticks.',
                                    icon: (
                                        <path d="M10 2a8 8 0 100 16 8 8 0 000-16zm.75 4.75a.75.75 0 00-1.5 0v3.5l-2.22 2.22a.75.75 0 101.06 1.06l2.47-2.47a.75.75 0 00.19-.53V6.75z" />
                                    ),
                                },
                            ].map((f) => (
                                <div
                                    key={f.title}
                                    className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm transition hover:shadow-md"
                                >
                                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                                        <svg
                                            className="h-5 w-5"
                                            viewBox="0 0 24 24"
                                            fill="currentColor"
                                            aria-hidden="true"
                                        >
                                            {f.icon}
                                        </svg>
                                    </div>
                                    <h3 className="mt-4 text-base font-semibold text-gray-900">
                                        {f.title}
                                    </h3>
                                    <p className="mt-2 text-sm leading-relaxed text-gray-600">
                                        {f.body}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </section>
                </main>

                <footer className="border-t border-gray-200 bg-white/60">
                    <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-3 px-6 py-6 text-sm text-gray-500 sm:flex-row sm:items-center lg:px-8">
                        <p>© 2026 CogniPath. Adaptive learning, made accessible.</p>
                        <div className="flex items-center gap-4">
                            <span className="inline-flex items-center gap-1.5">
                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                All systems online
                            </span>
                        </div>
                    </div>
                </footer>
            </div>
        </>
    );
}

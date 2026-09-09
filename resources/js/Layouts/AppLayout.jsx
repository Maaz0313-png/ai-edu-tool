import { Link, usePage } from '@inertiajs/react';
import { motion, AnimatePresence } from 'framer-motion';
import { useReducedMotion } from 'framer-motion';
import { useState, useEffect } from 'react';
import WelcomeModal from '@/Components/Onboarding/WelcomeModal';
import ErrorBoundary from '@/Components/ErrorBoundary';
import OfflineIndicator from '@/Components/OfflineIndicator';

const pageVariants = {
    initial: { opacity: 0, y: 8 },
    enter: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -8 },
};

const pageTransition = {
    type: 'tween',
    ease: 'easeInOut',
    duration: 0.25,
};

const navVariants = {
    closed: { opacity: 0, y: -8, pointerEvents: 'none' },
    open: { opacity: 1, y: 0, pointerEvents: 'auto' },
};

export default function AppLayout({ children }) {
    const { auth, flash } = usePage().props;
    const user = auth?.user;
    const shouldReduceMotion = useReducedMotion();
    const [mobileOpen, setMobileOpen] = useState(false);

    useEffect(() => {
        if (!mobileOpen) return;
        const onKey = (e) => {
            if (e.key === 'Escape') setMobileOpen(false);
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [mobileOpen]);

    useEffect(() => {
        if (mobileOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }
        return () => {
            document.body.style.overflow = '';
        };
    }, [mobileOpen]);

    const handleKeyboardFocus = (e) => {
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') {
            setTimeout(() => {
                e.target.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }, 300);
        }
    };

    return (
        <div className="min-h-screen bg-gray-50">
            <OfflineIndicator />
            <header className="border-b border-gray-200 bg-white">
                <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
                    <div className="flex items-center gap-8">
                        <Link href={route('dashboard')} className="flex items-center gap-2">
                            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
                                <span className="text-sm font-bold">C</span>
                            </div>
                            <span className="text-lg font-semibold text-gray-900">CogniPath</span>
                        </Link>
                        <nav className="hidden items-center gap-6 text-sm font-medium text-gray-600 sm:flex">
                            <Link href={route('dashboard')} className="hover:text-gray-900">
                                Dashboard
                            </Link>
                            <Link href={route('topics.index')} className="hover:text-gray-900">
                                New topic
                            </Link>
                            <Link href={route('sessions.index')} className="hover:text-gray-900">
                                Sessions
                            </Link>
                            <Link href={route('review.index')} className="hover:text-gray-900">
                                Review
                            </Link>
                        </nav>
                    </div>
                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={() => setMobileOpen((v) => !v)}
                            className="inline-flex h-11 w-11 items-center justify-center rounded-md text-gray-600 hover:text-gray-900 sm:hidden"
                            aria-label="Toggle menu"
                            aria-expanded={mobileOpen}
                        >
                            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                                {mobileOpen ? (
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                                ) : (
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
                                )}
                            </svg>
                        </button>
                        {user && (
                            <span className="hidden text-sm text-gray-600 sm:inline">
                                {user.email}
                            </span>
                        )}
                        <Link
                            href={route('logout')}
                            method="post"
                            as="button"
                            className="hidden rounded-md border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 sm:inline"
                        >
                            Log out
                        </Link>
                    </div>
                </div>

                <AnimatePresence>
                    {mobileOpen && (
                        <motion.nav
                            initial={shouldReduceMotion ? 'open' : 'closed'}
                            animate="open"
                            exit={shouldReduceMotion ? 'closed' : 'closed'}
                            variants={shouldReduceMotion ? {} : navVariants}
                            transition={{ duration: 0.2 }}
                            className="border-t border-gray-200 bg-white sm:hidden"
                        >
                            <div className="space-y-1 px-4 py-3">
                                <Link
                                    href={route('dashboard')}
                                    onClick={() => setMobileOpen(false)}
                                    className="block rounded-md px-3 py-3 text-base font-medium text-gray-700 hover:bg-gray-50"
                                >
                                    Dashboard
                                </Link>
                                <Link
                                    href={route('topics.index')}
                                    onClick={() => setMobileOpen(false)}
                                    className="block rounded-md px-3 py-3 text-base font-medium text-gray-700 hover:bg-gray-50"
                                >
                                    New topic
                                </Link>
                                <Link
                                    href={route('sessions.index')}
                                    onClick={() => setMobileOpen(false)}
                                    className="block rounded-md px-3 py-3 text-base font-medium text-gray-700 hover:bg-gray-50"
                                >
                                    Sessions
                                </Link>
                                <Link
                                    href={route('review.index')}
                                    onClick={() => setMobileOpen(false)}
                                    className="block rounded-md px-3 py-3 text-base font-medium text-gray-700 hover:bg-gray-50"
                                >
                                    Review
                                </Link>
                                <Link
                                    href={route('logout')}
                                    method="post"
                                    as="button"
                                    onClick={() => setMobileOpen(false)}
                                    className="block w-full rounded-md px-3 py-3 text-left text-base font-medium text-gray-700 hover:bg-gray-50"
                                >
                                    Log out
                                </Link>
                            </div>
                        </motion.nav>
                    )}
                </AnimatePresence>
            </header>

            {flash?.status && (
                <div className="mx-auto max-w-6xl px-4 pt-4 sm:px-6 lg:px-8">
                    <div className="rounded-md bg-green-50 p-3 text-sm font-medium text-green-700">
                        {flash.status}
                    </div>
                </div>
            )}

            {flash?.error && (
                <div className="mx-auto max-w-6xl px-4 pt-4 sm:px-6 lg:px-8">
                    <div className="rounded-md bg-red-50 p-3 text-sm font-medium text-red-700">
                        {flash.error}
                    </div>
                </div>
            )}

            <main
                className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8"
                onFocusCapture={handleKeyboardFocus}
            >
                <AnimatePresence mode="wait">
                    <motion.div
                        key={usePage().url}
                        initial={shouldReduceMotion ? false : 'initial'}
                        animate={shouldReduceMotion ? 'enter' : 'enter'}
                        exit={shouldReduceMotion ? false : 'exit'}
                        variants={shouldReduceMotion ? {} : pageVariants}
                        transition={shouldReduceMotion ? {} : pageTransition}
                    >
                        <ErrorBoundary>
                            {children}
                        </ErrorBoundary>
                    </motion.div>
                </AnimatePresence>
            </main>

            {user && !user.onboarding_completed && (
                <WelcomeModal
                    step={usePage().props.onboarding?.step ?? 0}
                    answers={usePage().props.onboarding?.answers ?? []}
                    totalSteps={usePage().props.onboarding?.totalSteps ?? 8}
                    skipped={usePage().props.onboarding?.skipped ?? false}
                />
            )}
        </div>
    );
}

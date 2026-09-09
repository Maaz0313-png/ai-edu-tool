import { useEffect, useRef } from 'react';
import { router } from '@inertiajs/react';

export default function WelcomeModal({ skipped }) {
    const continueButton = useRef(null);
    const dialogRef = useRef(null);

    useEffect(() => {
        continueButton.current?.focus();

        const onKeyDown = (event) => {
            if (event.key === 'Escape') {
                router.post(route('dashboard.onboarding.store'), { skip: true }, { preserveScroll: true });
            }

            if (event.key !== 'Tab' || !dialogRef.current) return;

            const focusable = dialogRef.current.querySelectorAll(
                'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
            );
            if (focusable.length === 0) return;

            const first = focusable[0];
            const last = focusable[focusable.length - 1];

            if (event.shiftKey) {
                if (document.activeElement === first) {
                    event.preventDefault();
                    last.focus();
                }
            } else {
                if (document.activeElement === last) {
                    event.preventDefault();
                    first.focus();
                }
            }
        };

        window.addEventListener('keydown', onKeyDown);

        return () => window.removeEventListener('keydown', onKeyDown);
    }, []);

    if (skipped) {
        return null;
    }

    const finish = () => router.post(route('dashboard.onboarding.store'), { skip: false }, { preserveScroll: true });

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="presentation">
            <div
                ref={dialogRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby="welcome-title"
                className="w-full max-w-lg rounded-xl border border-gray-200 bg-white p-6 shadow-xl"
            >
                <h2 id="welcome-title" className="text-lg font-semibold text-gray-900">Welcome to CogniPath</h2>
                <p className="mt-2 text-sm leading-6 text-gray-600">
                    Lessons may be AI-generated and can contain mistakes. Check important claims with a trusted source.
                    Your quiz answers improve your study plan; we do not use scrolling or click behavior to profile you.
                </p>
                <p className="mt-3 text-sm leading-6 text-gray-600">
                    Use hints before submitting when you need support. You can review and manage learning history from your account.
                </p>
                <div className="mt-6 flex justify-end gap-3">
                    <button type="button" onClick={finish} className="rounded-md px-4 py-2 text-sm font-medium text-gray-600 hover:text-gray-900">Skip</button>
                    <button ref={continueButton} type="button" onClick={finish} className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2">Continue</button>
                </div>
            </div>
        </div>
    );
}

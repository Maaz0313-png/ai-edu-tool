import { Head, Link } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';

export default function NotFound() {
    return (
        <AppLayout>
            <Head title="Page not found" />

            <div className="flex min-h-[50vh] flex-col items-center justify-center px-4">
                <div className="w-full max-w-md rounded-xl border border-gray-200 bg-white p-6 text-center shadow-sm">
                    <p className="text-sm font-medium uppercase tracking-wide text-indigo-600">404</p>
                    <h1 className="mt-2 text-2xl font-semibold tracking-tight text-gray-900">Page not found</h1>
                    <p className="mt-2 text-sm text-gray-600">
                        The page you are looking for does not exist or has been moved.
                    </p>
                    <Link
                        href="/dashboard"
                        className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-md border border-transparent bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
                    >
                        Back to dashboard
                    </Link>
                </div>
            </div>
        </AppLayout>
    );
}

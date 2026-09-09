import { Head, Link, useForm, usePage } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import { InputError } from '@/Components/InputError';
import { InputLabel } from '@/Components/InputLabel';
import { PrimaryButton } from '@/Components/PrimaryButton';
import { TextInput } from '@/Components/TextInput';

export default function Edit({ mustVerifyEmail, status }) {
    const user = usePage().props.auth.user;

    const { data, setData, patch, processing, errors, recentlySuccessful } = useForm({
        name: user.name,
        email: user.email,
    });

    const submit = (e) => {
        e.preventDefault();
        patch(route('profile.update'));
    };

    return (
        <AppLayout>
            <Head title="Profile" />

            <div className="space-y-6">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight text-gray-900">Profile</h1>
                    <p className="mt-1 text-sm text-gray-600">
                        Update your name and email address.
                    </p>
                </div>

                <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                    <form onSubmit={submit} className="space-y-4">
                        <div>
                            <InputLabel htmlFor="name" value="Name" />
                            <TextInput
                                id="name"
                                name="name"
                                value={data.name}
                                className="mt-1 block w-full"
                                autoComplete="name"
                                onChange={(e) => setData('name', e.target.value)}
                                required
                            />
                            <InputError message={errors.name} className="mt-2" />
                        </div>

                        <div>
                            <InputLabel htmlFor="email" value="Email" />
                            <TextInput
                                id="email"
                                type="email"
                                name="email"
                                value={data.email}
                                className="mt-1 block w-full"
                                autoComplete="username"
                                onChange={(e) => setData('email', e.target.value)}
                                required
                            />
                            <InputError message={errors.email} className="mt-2" />
                        </div>

                        {mustVerifyEmail && user.email_verified_at === null && (
                            <div className="rounded-md bg-yellow-50 p-3 text-sm text-yellow-800">
                                Your email address is unverified.{' '}
                                <Link
                                    href={route('verification.send')}
                                    method="post"
                                    as="button"
                                    className="font-medium underline hover:text-yellow-900"
                                >
                                    Click here to re-send the verification email.
                                </Link>
                            </div>
                        )}

                        <div className="flex items-center gap-4">
                            <PrimaryButton disabled={processing}>
                                {processing ? 'Saving…' : 'Save'}
                            </PrimaryButton>
                            {recentlySuccessful && (
                                <p className="text-sm text-green-600">Saved.</p>
                            )}
                            {status === 'profile-updated' && !recentlySuccessful && (
                                <p className="text-sm text-green-600">Saved.</p>
                            )}
                        </div>
                    </form>
                </div>

                <div className="rounded-xl border border-red-200 bg-red-50 p-6">
                    <h2 className="text-base font-semibold text-red-900">Learning data</h2>
                    <p className="mt-1 text-sm text-red-800">Delete your sessions, answers, progress, and review schedule. This cannot be undone.</p>
                    <div className="mt-4 flex flex-wrap gap-3">
                        <a
                            href={route('dashboard.export')}
                            className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                        >
                            Export learning data
                        </a>
                        <Link
                            href={route('profile.learning-data.destroy')}
                            method="delete"
                            as="button"
                            className="rounded-md bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
                        >
                            Delete learning data
                        </Link>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}

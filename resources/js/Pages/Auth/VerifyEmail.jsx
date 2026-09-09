import { Head, Link, useForm } from '@inertiajs/react';
import AuthLayout from '@/Layouts/AuthLayout';
import { PrimaryButton } from '@/Components/PrimaryButton';

export default function VerifyEmail({ status }) {
    const { post, processing } = useForm({});

    const submit = (e) => {
        e.preventDefault();
        post(route('verification.send'));
    };

    return (
        <AuthLayout title="Verify your email">
            <Head title="Email verification" />

            <p className="mb-4 text-sm text-gray-600">
                Thanks for signing up! Before getting started, could you verify your email
                address by clicking on the link we just emailed to you? If you didn't receive
                the email, we will gladly send you another.
            </p>

            {status === 'verification-link-sent' && (
                <div className="mb-4 rounded-md bg-green-50 p-3 text-sm font-medium text-green-700">
                    A new verification link has been sent to the email address you provided
                    during registration.
                </div>
            )}

            <form onSubmit={submit} className="space-y-4">
                <PrimaryButton disabled={processing} className="w-full justify-center">
                    {processing ? 'Sending…' : 'Resend verification email'}
                </PrimaryButton>

                <Link
                    href={route('logout')}
                    method="post"
                    as="button"
                    className="block w-full text-center text-sm text-gray-600 underline hover:text-gray-900"
                >
                    Log out
                </Link>
            </form>
        </AuthLayout>
    );
}

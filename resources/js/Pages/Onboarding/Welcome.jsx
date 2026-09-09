import { Head } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import WelcomeModal from '@/Components/Onboarding/WelcomeModal';

export default function OnboardingWelcome({ step = 0, answers = [], totalSteps = 8, skipped = false }) {
    return (
        <AppLayout>
            <Head title="Welcome" />
            <WelcomeModal step={step} answers={answers} totalSteps={totalSteps} skipped={skipped} />
            <div className="mx-auto max-w-3xl py-20 text-center">
                <p className="text-sm text-gray-600">Complete the quick setup to personalize your learning experience.</p>
            </div>
        </AppLayout>
    );
}

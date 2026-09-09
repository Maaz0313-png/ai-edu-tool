import { Head, useForm } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';

export default function TopicsIndex({ suggestedTopics = [] }) {
    const { data, setData, post, processing, errors, reset } = useForm({
        topic: '',
    });

    const submit = (e) => {
        e.preventDefault();
        post(route('topics.store'), {
            onSuccess: () => reset(),
        });
    };

    const pickSuggestion = (topic) => {
        setData('topic', typeof topic === 'string' ? topic : topic.name);
    };

    const reasonLabel = {
        needs_practice: 'Weak area',
        review_due: 'Review due',
        new: 'New topic',
        suggested: 'Suggested',
    };

    return (
        <AppLayout>
            <Head title="Pick a topic" />

            <div className="mx-auto max-w-2xl space-y-8">
                <div>
                    <h1 className="text-3xl font-semibold tracking-tight text-gray-900">
                        What do you want to learn?
                    </h1>
                    <p className="mt-2 text-sm text-gray-600">
                        Type any subject. CogniPath will generate a short adaptive lesson and quiz,
                        then keep refining based on how you engage.
                    </p>
                </div>

                <form onSubmit={submit} className="space-y-4">
                    <div>
                        <label
                            htmlFor="topic"
                            className="block text-sm font-medium text-gray-700"
                        >
                            Topic
                        </label>
                        <input
                            id="topic"
                            name="topic"
                            type="text"
                            required
                            autoFocus
                            value={data.topic}
                            onChange={(e) => setData('topic', e.target.value)}
                            placeholder="e.g. Black holes, Macroeconomics, Salsa dancing…"
                            className="mt-1 block w-full rounded-md border-gray-300 bg-white px-3 py-2 text-base shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                            maxLength={120}
                        />
                        {errors.topic && (
                            <p className="mt-1 text-sm text-red-600">{errors.topic}</p>
                        )}
                        <p className="mt-1 text-xs text-gray-500">
                            {data.topic.length} / 120 characters
                        </p>
                    </div>

                    <button
                        type="submit"
                        disabled={processing || data.topic.trim().length < 2}
                        className="inline-flex min-h-[44px] w-full items-center justify-center rounded-md border border-transparent bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {processing ? 'Starting…' : 'Generate lesson'}
                    </button>
                </form>

                {suggestedTopics.length > 0 && (
                    <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                        <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
                            Recommended for you
                        </h2>
                        <div className="mt-3 flex flex-wrap gap-2">
                            {suggestedTopics.map((t) => {
                                const name = typeof t === 'string' ? t : t.name;
                                const reason = typeof t === 'string' ? 'suggested' : (t.reason || 'suggested');

                                return (
                                    <button
                                        key={name}
                                        type="button"
                                        onClick={() => pickSuggestion(t)}
                                        className="rounded-full border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-700 transition hover:border-indigo-400 hover:bg-indigo-50 hover:text-indigo-700"
                                    >
                                        {name}
                                        {reason && reason !== 'suggested' && (
                                            <span className="ml-1.5 text-xs text-gray-400">
                                                ({reasonLabel[reason] || reason})
                                            </span>
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
export default function AuthLayout({ children, title, maxWidth = 'max-w-2xl' }) {
    return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-gray-50 px-4 py-12 sm:px-6 lg:px-8">
            <div className={`w-full ${maxWidth}`}>
                <div className="mb-8 flex flex-col items-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
                        <span className="text-xl font-bold">C</span>
                    </div>
                    <h1 className="mt-4 text-2xl font-semibold tracking-tight text-gray-900">
                        CogniPath
                    </h1>
                </div>

                <div className="rounded-xl border border-gray-200 bg-white p-8 shadow-sm">
                    {title ? (
                        <h2 className="mb-6 text-center text-lg font-medium text-gray-900">
                            {title}
                        </h2>
                    ) : null}
                    {children}
                </div>
            </div>
        </div>
    );
}

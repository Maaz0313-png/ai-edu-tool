import { Component } from 'react';

export default class ErrorBoundary extends Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true, error };
    }

    componentDidCatch(error, errorInfo) {
        console.error('ErrorBoundary caught an error', error, errorInfo);
    }

    handleReset = () => {
        this.setState({ hasError: false, error: null });
    };

    render() {
        if (this.state.hasError) {
            return (
                <div className="flex min-h-[50vh] flex-col items-center justify-center px-4">
                    <div className="w-full max-w-md rounded-xl border border-red-200 bg-white p-6 text-center shadow-sm">
                        <h2 className="text-lg font-semibold text-gray-900">Something went wrong</h2>
                        <p className="mt-2 text-sm text-gray-600">
                            The application hit an unexpected error. You can try again or go back to the dashboard.
                        </p>
                        <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
                            <button
                                type="button"
                                onClick={this.handleReset}
                                className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-transparent bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
                            >
                                Try again
                            </button>
                            <a
                                href="/dashboard"
                                className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                            >
                                Back to dashboard
                            </a>
                        </div>
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}

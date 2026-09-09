import { createInertiaApp } from '@inertiajs/react';
import { createRoot } from 'react-dom/client';
import { route as ziggyRoute } from 'ziggy-js';

globalThis.route = (name, params, absolute) => {
    const ziggy = window?.__INERTIA_PROPS__?.page?.props?.ziggy;
    if (!ziggy) {
        throw new Error('Ziggy props not available on the initial page. Pass ziggy in HandleInertiaRequests::share().');
    }
    return ziggyRoute(name, params, absolute, ziggy);
};

createInertiaApp({
    resolve: (name) => {
        const pages = import.meta.glob('./Pages/**/*.jsx', { eager: true });
        return pages[`./Pages/${name}.jsx`];
    },
    setup({ el, App, props }) {
        if (props.initialPage?.props?.ziggy) {
            globalThis.route = (name, params, absolute) =>
                ziggyRoute(name, params, absolute, props.initialPage.props.ziggy);
        }
        createRoot(el).render(<App {...props} />);
    },
});

import { usePage } from '@inertiajs/react';
import { route as ziggyRoute } from 'ziggy-js';

export function route(name, params, absolute) {
    const { ziggy } = usePage().props;
    if (!ziggy) {
        throw new Error('Ziggy props not available. Make sure HandleInertiaRequests::share() includes "ziggy".');
    }
    return ziggyRoute(name, params, absolute, ziggy);
}

import { forwardRef } from 'react';

export const TextInput = forwardRef(function TextInput(
    { className = '', isFocused = false, ...props },
    ref,
) {
    return (
        <input
            {...props}
            ref={ref}
            autoFocus={isFocused}
            className={
                'w-full rounded-md border-gray-300 bg-white px-3 py-2 text-sm shadow-sm transition focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 disabled:opacity-50 ' +
                className
            }
        />
    );
});

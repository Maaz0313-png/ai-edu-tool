export function InputError({ message, className = '', ...props }) {
    if (!message) return null;
    return (
        <p {...props} className={'mt-1 text-sm text-red-600 ' + className}>
            {message}
        </p>
    );
}

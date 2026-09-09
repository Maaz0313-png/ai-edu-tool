import DOMPurify from 'dompurify';

const ALLOWED_TAGS = [
    'b', 'i', 'em', 'strong', 'a', 'p', 'br', 'ul', 'ol', 'li',
    'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'code', 'pre', 'blockquote',
    'table', 'thead', 'tbody', 'tr', 'th', 'td', 'span', 'div', 'hr',
    'sup', 'sub', 'mark',
];

const ALLOWED_ATTR = ['href', 'target', 'rel', 'class', 'id'];

export function sanitizeHtml(dirty) {
    if (typeof dirty !== 'string') {
        return '';
    }

    return DOMPurify.sanitize(dirty, {
        ALLOWED_TAGS,
        ALLOWED_ATTR,
        ALLOW_DATA_ATTR: false,
    });
}

export function SanitizedHtml({ html, className = '', as: Tag = 'div', ...rest }) {
    if (!html || typeof html !== 'string') {
        return null;
    }

    return (
        <Tag
            className={className}
            dangerouslySetInnerHTML={{ __html: sanitizeHtml(html) }}
            {...rest}
        />
    );
}

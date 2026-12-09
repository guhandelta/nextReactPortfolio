export const getCookieFromReq = (req, cookieKey) => {
    if (!req || !req.headers || !req.headers.cookie) {
        return undefined;
    }

    const prefix = `${cookieKey}=`;
    const cookie = req.headers.cookie
        .split(';')
        .map((c) => c.trim())
        .find((c) => c.startsWith(prefix));

    if (!cookie) {
        return undefined;
    }

    const rawValue = cookie.slice(prefix.length);
    try {
        return decodeURIComponent(rawValue);
    } catch {
        return rawValue;
    }
};

export const isSafeHttpUrl = (value) => {
    if (typeof value !== 'string' || !value.trim()) {
        return false;
    }
    try {
        const parsed = new URL(value.trim());
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
        return false;
    }
};

/**
 * Lightweight HTML sanitizer for rendering trusted admin-authored blog HTML safely.
 * Strips dangerous elements, inline event handlers, and non-http(s) URLs.
 */
export const sanitizeHtml = (html) => {
    if (typeof html !== 'string') {
        return '';
    }
    return html
        .replace(/<(script|style|iframe|object|embed|form)[\s\S]*?>[\s\S]*?<\/\1>/gi, '')
        .replace(/<(script|style|iframe|object|embed|form)[^>]*\/?>/gi, '')
        .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
        .replace(/(href|src)\s*=\s*(["'])\s*(?:javascript|data|vbscript):[^"']*\2/gi, '$1=$2#$2');
};

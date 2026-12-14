/**
 * Small JSON helper for background saves (e.g. attendance auto-save).
 * Sends Laravel's XSRF token from the cookie so CSRF protection still applies.
 */
function xsrfToken(): string {
    const match = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]+)/);

    return match ? decodeURIComponent(match[1]) : '';
}

export class HttpError extends Error {
    constructor(
        message: string,
        public status: number,
    ) {
        super(message);
    }
}

export async function postJson<T>(url: string, body: unknown): Promise<T> {
    const response = await fetch(url, {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
            'X-XSRF-TOKEN': xsrfToken(),
        },
        body: JSON.stringify(body),
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        const message =
            (data as { message?: string }).message ??
            (response.status === 419
                ? 'Your session expired. Please refresh the page.'
                : 'Could not save. Please try again.');
        throw new HttpError(message, response.status);
    }

    return data as T;
}

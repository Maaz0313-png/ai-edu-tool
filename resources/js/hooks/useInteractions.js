const CSRF = () => document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') ?? '';

export async function logInteractions(sessionId, signals, clickRatePerSec) {
    if (!sessionId || !Array.isArray(signals) || signals.length === 0) {
        return;
    }

    const payload = {
        session_id: sessionId,
        signals,
    };

    if (typeof clickRatePerSec === 'number') {
        payload.clickRatePerSec = clickRatePerSec;
    }

    try {
        await fetch('/interactions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRF-TOKEN': CSRF(),
                Accept: 'application/json',
            },
            body: JSON.stringify(payload),
        });
    } catch (e) {
        if (e?.name === 'AbortError' || e?.name === 'CancelError') {
            return;
        }
    }
}

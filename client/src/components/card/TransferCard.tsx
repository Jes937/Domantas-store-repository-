import { useEffect, useState, type FormEvent } from "react";
import { api } from "../../api/client.ts";
import { RequestStatus, type TransferRequestSummary } from "../../api/Api.ts";

// Reads the error message the API sends back (e.g. "You can transfer at most one week")
async function errorText(err: unknown, fallback: string) {
    return err instanceof Response ? await err.text() : fallback;
}

// Coloured label for each status (same badges as My requests)
const STATUS_BADGE: Record<RequestStatus, { label: string; className: string }> = {
    [RequestStatus.Pending]: { label: "Waiting for approval", className: "badge badge-pending" },
    [RequestStatus.Approved]: { label: "Approved", className: "badge badge-approved" },
    [RequestStatus.Rejected]: { label: "Rejected", className: "badge badge-rejected" },
    [RequestStatus.Cancelled]: { label: "Cancelled", className: "badge badge-neutral" },
};

// Overview card: the employee asks to move up to one week of holiday to the next period
export function TransferCard({ maxHours }: { maxHours: number }) {
    const [transfers, setTransfers] = useState<TransferRequestSummary[]>([]);
    const [hours, setHours] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        void loadTransfers();
    }, []);

    async function loadTransfers() {
        try {
            const res = await api.transfer.transferGetMine();
            setTransfers(res.data);
        } catch {
            setTransfers([]);
        }
    }

    async function handleSubmit(e: FormEvent) {
        e.preventDefault();
        setError(null);
        setBusy(true);

        try {
            await api.transfer.transferCreate({ hours: Number(hours) });
            setHours("");
            await loadTransfers();
        } catch (err) {
            console.error(err);
            setError(await errorText(err, "Could not send the transfer request."));
        } finally {
            setBusy(false);
        }
    }

    // The newest request decides what the card shows
    const latest = transfers[0];
    const isPending = latest?.status === RequestStatus.Pending;
    const badge = latest?.status !== undefined ? STATUS_BADGE[latest.status] : undefined;

    return (
        <div className="card overview-transfer">
            <h2>⇄ Transfer to next year</h2>
            <p>
                Up to 1 week ({maxHours.toFixed(2)} h) of unused holiday can move on,
                with the accountant's approval and a written agreement.
            </p>

            {/* Status of the latest request */}
            {latest && badge && (
                <div className="transfer-status">
                    <span className="mono">{(latest.hours ?? 0).toFixed(2)} h</span>
                    <span className={badge.className}>{badge.label}</span>
                    {latest.reason && <small>Reason: {latest.reason}</small>}
                </div>
            )}

            {/* Form, hidden while a request is waiting */}
            {!isPending && (
                <form className="transfer-form" onSubmit={handleSubmit} noValidate>
                    <label htmlFor="transferHours">Hours to transfer</label>
                    <div className="transfer-row">
                        <input
                            id="transferHours"
                            type="number"
                            min="0.5"
                            max={maxHours}
                            step="0.5"
                            value={hours}
                            onChange={e => setHours(e.target.value)}
                            required
                        />
                        <button type="submit" className="btn btn-primary btn-small" disabled={busy}>
                            {busy ? "Sending…" : "Request transfer"}
                        </button>
                    </div>
                </form>
            )}

            {error && <p className="alert" role="alert">{error}</p>}
        </div>
    );
}
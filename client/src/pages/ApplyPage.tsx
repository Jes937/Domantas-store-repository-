import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { api } from "../api/client";
import { HolidayAccount, type AccountBalance } from "../api/Api";

export function ApplyPage() {
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");
    const [account, setAccount] = useState(HolidayAccount.Week1To5);
    const [message, setMessage] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    const [balance, setBalance] = useState<AccountBalance[]>([]);

    // Show the balance next to the form, so you know what you can take
    function loadBalance() {
        api.balance.balanceGet()
            .then(res => setBalance(res.data))
            .catch(() => setBalance([]));
    }

    useEffect(loadBalance, []);

    async function handleSubmit(e: FormEvent) {
        e.preventDefault();
        setMessage(null);
        setError(null);
        setBusy(true);

        try {
            const res = await api.holidayRequest.holidayRequestCreate({ startDate, endDate, account });
            setMessage(`Sent! ${Number(res.data.hours).toFixed(2)} hours, waiting for approval.`);
            setStartDate("");
            setEndDate("");
            loadBalance();
        } catch (err) {
            setError(err instanceof Response ? await err.text() : "Something went wrong.");
        } finally {
            setBusy(false);
        }
    }

    const hoursOn = (a: HolidayAccount) => balance.find(b => b.account === a)?.hours ?? 0;

    return (
        <section>
            <div className="page-header">
                <h1>Apply for holiday</h1>
                <p>Choose your days and which account to use. Weekends are not counted.</p>
            </div>

            <div className="apply-layout">
                <form className="card apply-form" onSubmit={handleSubmit}>
                    <div className="apply-dates">
                        <div className="field">
                            <label htmlFor="startDate">First day</label>
                            <input id="startDate" type="date" value={startDate}
                                   onChange={(e) => setStartDate(e.target.value)} required />
                        </div>

                        <div className="field">
                            <label htmlFor="endDate">Last day</label>
                            <input id="endDate" type="date" value={endDate} min={startDate}
                                   onChange={(e) => setEndDate(e.target.value)} required />
                        </div>
                    </div>

                    <fieldset className="apply-accounts">
                        <legend>Account</legend>
                        <label className={account === HolidayAccount.Week1To5 ? "apply-account selected" : "apply-account"}>
                            <input type="radio" name="account"
                                   checked={account === HolidayAccount.Week1To5}
                                   onChange={() => setAccount(HolidayAccount.Week1To5)} />
                            <span>Weeks 1–5</span>
                            <small>{hoursOn(HolidayAccount.Week1To5).toFixed(2)} h free</small>
                        </label>
                        <label className={account === HolidayAccount.Week6 ? "apply-account selected" : "apply-account"}>
                            <input type="radio" name="account"
                                   checked={account === HolidayAccount.Week6}
                                   onChange={() => setAccount(HolidayAccount.Week6)} />
                            <span>6th week</span>
                            <small>{hoursOn(HolidayAccount.Week6).toFixed(2)} h free</small>
                        </label>
                    </fieldset>

                    {error && <p className="alert" role="alert">{error}</p>}
                    {message && (
                        <p className="notice" role="status">
                            {message} <Link to="/my-requests">See my requests</Link>
                        </p>
                    )}

                    <button type="submit" className="btn btn-primary" disabled={busy}>
                        {busy ? "Sending…" : "Send request"}
                    </button>
                </form>

                <aside className="card apply-help">
                    <h2>Good to know</h2>
                    <ul>
                        <li>Apply at least 1 month ahead (3 months for main holiday). The 6th week needs no notice.</li>
                        <li>You apply in whole days. Each day costs the hours from your work schedule (Mon–Thu 7.5 h, Fri 7 h for full time).</li>
                        <li>The accountant approves or rejects your request.</li>
                        <li>You can cancel a request while it is pending.</li>
                    </ul>
                    <Link to="/policy">Read the holiday policy</Link>
                </aside>
            </div>
        </section>
    );
}
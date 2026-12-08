import {api} from "../api/client.ts";
import {type FormEvent, useEffect, useState} from "react";
import type {HolidaysDB} from "@/api/Api.ts";
import { useDialog } from "../components/useDialog";

export function HolidaysPage() {

    const [date, setDate] = useState("");
    const [name, setName] = useState<string>("");
    const [submitRunning, setSubmitRunning] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [holidays, setHolidays] = useState<HolidaysDB[]>([]);
    const { confirm, dialog } = useDialog();
    
    useEffect(() => {
        api.holidays
            .holidaysGetHolidays()
            .then((response) => setHolidays([...response.data].sort(
                (a, b) =>
                    new Date(b.holidayDate ?? "").getTime() -
                    new Date(a.holidayDate ?? "").getTime()
            )))
            .catch(console.error);
    }, []);

    function addHoliday(holiday: HolidaysDB) {
        setHolidays(current =>
            [...current, holiday].sort(
                (a, b) =>
                    new Date(b.holidayDate ?? "").getTime() -
                    new Date(a.holidayDate ?? "").getTime()
            )
        );
    }

    async function deleteHoliday(holiday: HolidaysDB) {
        const ok = await confirm({
            title: "Delete this holiday?",
            message: <>{holiday.holidayName} · {new Date(holiday.holidayDate ?? "").toLocaleDateString("da-DK")}</>,
            confirmLabel: "Delete",
            cancelLabel: "Keep it",
            danger: true,
        });
        if (!ok) return;

        setError(null);
        try {
            await api.holidays.holidaysDelete(holiday.holidayID!);
            setHolidays(current => current.filter(h => h.holidayID !== holiday.holidayID));
        } catch (error: any) {
            setError(typeof error.error === "string" ? error.error : "Failed to delete holiday.");
        }
    }

    async function formSubmit(e: FormEvent) {
        e.preventDefault();
        setError(null);
        setSubmitRunning(true);
        try {
            const response = await api.holidays.holidaysCreate({
                name,
                date,
            });
            addHoliday(response.data)
            setName("");
            setDate("");
        }
        catch (error: any) {
            setError(typeof error.error === "string" ? error.error : "Failed to create holiday.")
        }
        finally {
            setSubmitRunning(false);
        }
    }

    return <section>
        {dialog}
        <div className="page-header">
            <h1>Public holidays</h1>
            <p>Create and manage company holidays.</p>
        </div>
        <div className="holidays-layout">
            <form className="card holidays-form" onSubmit={formSubmit}>
                <h2>Add holiday</h2>
                <div className="field">
                    <label htmlFor="date">Date</label>
                    <input id="date" type="date" value={date} onChange={(e) => setDate(e.target.value)} required/>
                </div>
                <div className="field">
                    <label htmlFor="name">Holiday name</label>
                    <input id="name" type="text" value={name} onChange={(e) => setName(e.target.value)} required/>
                </div>
                <br/>
                <button type="submit" className="btn btn-primary" disabled={submitRunning}>
                    {submitRunning ? "Saving..." : "Add holiday"}
                </button>
                {error && (
                    <p className="alert" role="alert">
                        {error}
                    </p>
                )}
            </form>
            <br/> <br/>
            <div className="card">
                <div className="overview-card-head">
                    <h2>Registered holidays</h2>
                    <span className="muted">{holidays.length} holidays</span>
                </div>
                <table className="table">
                    <thead>
                    <tr>
                        <th>Name</th>
                        <th>Date</th>
                        <th></th>
                    </tr>
                    </thead>
                    <tbody>
                    {holidays.map((e) => (
                        <tr key={e.holidayID}>
                            <td>{e.holidayName}</td>
                            <td>
                                {e.holidayDate
                                    ? new Date(e.holidayDate)
                                        .toLocaleDateString("da-DK")
                                    : ""}
                            </td>
                            <td>
                                <button type="button" className="btn btn-small" onClick={() => deleteHoliday(e)}>
                                    Delete
                                </button>
                            </td>
                        </tr>
                    ))}
                    </tbody>
                </table>
            </div>
        </div>
    </section>
}
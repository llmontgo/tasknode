import { useEffect, useState } from "react";
import { requestJson } from "../../api";

const entry = "/governance/entry-001";

export function GovernanceReplay() {
  const [open, setOpen] = useState(false);
  const [answer, setAnswer] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!open || answer) return;
    const controller = new AbortController();
    requestJson(`${entry}/final-answer.json`, { signal: controller.signal })
      .then(({ ok, body }) => {
        if (!ok || !body?.answer) throw new Error("missing_answer");
        if (!controller.signal.aborted) setAnswer(body);
      })
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [open, answer, attempt]);

  return <details className="hgc-governance" onToggle={event => setOpen(event.currentTarget.open)}>
    <summary>Governance replay · November 9 decision</summary>
    {open && <div className="hgc-governance-body">
      {answer ? <>
        <h2>Run {answer.run} · Final guidance</h2>
        <p>{answer.model} · {answer.rankReceipts} rank receipts</p>
        <p className="hgc-message-text">{answer.answer}</p>
      </> : failed ? <p role="alert">The recorded answer could not be loaded. <button type="button" onClick={() => { setFailed(false); setAttempt(n => n + 1); }}>Retry</button></p>
        : <p role="status">Loading the recorded answer…</p>}
      <p><a href={`${entry}/replay.html#actions`}>Inspect the five recommendations</a> · <a href={`${entry}/evidence.zip`} download>Download evidence</a></p>
    </div>}
  </details>;
}

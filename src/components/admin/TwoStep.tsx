'use client'

import { Button } from '@payloadcms/ui'
import { useState, type FormEvent } from 'react'

type Props = { state: 'ok' | 'enrol' | 'challenge'; enabled: boolean; recent: boolean; codesLeft: number; required: boolean; email: string; next: string }
type Answer = { message?: string; errors?: { message: string }[]; key?: string; qr?: string; codes?: string[] }

async function call(path: string, code = '') {
  const response = await fetch(`/api/users/mfa/${path}`, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code }) })
  const answer = (await response.json().catch(() => ({}))) as Answer
  if (!response.ok) throw new Error(answer.errors?.[0]?.message ?? answer.message ?? 'This did not work. Try again.')
  return answer
}

function CodeForm({ label, hint, action, recovery, onCode }: { label: string; hint?: string; action: string; recovery?: boolean; onCode: (code: string) => Promise<void> }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    setBusy(true)
    setError('')
    try {
      await onCode(String(new FormData(form).get('code')))
    } catch (problem) {
      setError((problem as Error).message)
      form.querySelector('input')?.select()
    }
    setBusy(false)
  }
  return (
    <form className="bd-code" onSubmit={(event) => void submit(event)}>
      <label htmlFor="bd-code">{label}</label>
      <input key={String(recovery)} id="bd-code" name="code" required autoFocus autoComplete="one-time-code" autoCapitalize="characters" spellCheck={false} maxLength={recovery ? 24 : 7} inputMode={recovery ? 'text' : 'numeric'} aria-describedby="bd-code-note" aria-invalid={Boolean(error)} />
      <p id="bd-code-note" className={error ? 'bd-wrong' : 'bd-empty'} role={error ? 'alert' : undefined}>{error || hint}</p>
      <Button type="submit" disabled={busy} margin={false}>{action}</Button>
    </form>
  )
}

function RecoveryCodes({ codes, onDone }: { codes: string[]; onDone: () => void }) {
  const [saved, setSaved] = useState(false)
  const text = codes.join('\n')
  return (
    <>
      <h1>Save your recovery codes</h1>
      <p>Each code signs you in once when you do not have your phone. They are shown only now. Keep them in a password manager or on paper, not on the same phone.</p>
      <ul className="bd-codes">{codes.map((code) => <li key={code}><code>{code}</code></li>)}</ul>
      <div className="bd-actions">
        <Button buttonStyle="secondary" margin={false} onClick={() => void navigator.clipboard.writeText(text)}>Copy</Button>
        <Button buttonStyle="secondary" margin={false} el="anchor" url={`data:text/plain;charset=utf-8,${encodeURIComponent(`Bagdhara recovery codes\n\n${text}\n`)}`} extraButtonProps={{ download: 'bagdhara-recovery-codes.txt' }}>Download</Button>
      </div>
      <label className="bd-check"><input type="checkbox" checked={saved} onChange={(event) => setSaved(event.target.checked)} /> I have saved these codes</label>
      <Button disabled={!saved} margin={false} onClick={onDone}>Continue</Button>
    </>
  )
}

export function TwoStep({ state, enabled, recent, codesLeft, required, email, next }: Props) {
  const [setup, setSetup] = useState<{ key: string; qr: string } | null>(null)
  const [codes, setCodes] = useState<string[] | null>(null)
  const [recovery, setRecovery] = useState(false)
  const [error, setError] = useState('')

  const goOn = () => location.assign(state === 'ok' ? '/admin/two-step' : next)
  const leave = async () => {
    await call('leave').catch(() => null)
    // A full load, so that nothing of the old session stays in memory.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    location.assign('/admin/login')
  }
  const attempt = (work: () => Promise<void>) => () => {
    setError('')
    void work().catch((problem: Error) => setError(problem.message))
  }
  const start = attempt(async () => setSetup((await call('start')) as { key: string; qr: string }))
  const leaveButton = state !== 'ok' && <Button buttonStyle="transparent" margin={false} onClick={() => void leave()}>Use another account</Button>
  const problem = error && <p className="bd-notice" role="alert">{error}</p>

  if (codes) return <RecoveryCodes codes={codes} onDone={goOn} />

  if (setup) {
    return (
      <>
        <h1>Connect your authenticator app</h1>
        <ol className="bd-steps">
          <li>Open Google Authenticator, Microsoft Authenticator or a similar app on your phone, and add an account.</li>
          <li>
            Scan this code.
            <img className="bd-qr" src={setup.qr} alt="Code for your authenticator app. The same key is written below." width={220} height={220} />
            <span>Or type this key: <code className="bd-key">{setup.key}</code></span>
          </li>
          <li>Enter the 6 digits that the app shows. Nothing changes until this code is right.</li>
        </ol>
        <CodeForm label="6-digit code" action="Turn on two-step sign-in" onCode={async (code) => setCodes((await call('enable', code)).codes ?? [])} />
        {leaveButton}
      </>
    )
  }

  if (state === 'challenge') {
    return (
      <>
        <h1>Two-step sign-in</h1>
        <p>{recovery ? 'Enter one of the recovery codes that you saved.' : 'Enter the 6 digits from your authenticator app.'} You are signing in as {email}.</p>
        <CodeForm label={recovery ? 'Recovery code' : '6-digit code'} recovery={recovery} action="Sign in" onCode={async (code) => { await call('verify', code); goOn() }} />
        <Button buttonStyle="transparent" margin={false} onClick={() => setRecovery(!recovery)}>{recovery ? 'Use the app instead' : 'I do not have my phone'}</Button>
        {recovery && <p className="bd-empty">No recovery codes left? An owner can reset your two-step sign-in under Users.</p>}
        {leaveButton}
      </>
    )
  }

  if (!enabled) {
    return (
      <>
        <h1>Two-step sign-in</h1>
        <p>{required ? 'Your role can see customer details or change accounts, so a password alone is not enough.' : 'Your role does not need it, but it protects your account when someone learns your password.'} You need an authenticator app on your phone. It takes about two minutes.</p>
        {problem}
        {recent ? <Button margin={false} onClick={start}>Set up</Button> : (
          <><p>You signed in a while ago. Sign in again to go on.</p><Button margin={false} onClick={() => void leave()}>Sign in again</Button></>
        )}
        {recent && leaveButton}
      </>
    )
  }

  return (
    <>
      <h1>Two-step sign-in</h1>
      <p className="bd-notice ok">It is on for {email}. {codesLeft === 1 ? '1 recovery code is' : `${codesLeft} recovery codes are`} left.</p>
      {codesLeft < 3 && <p className="bd-notice" role="status">Create new recovery codes soon.</p>}
      {problem}
      {recent ? (
        <>
          <p>You confirmed with a code in the last 10 minutes, so you can change accounts and these settings now.</p>
          <div className="bd-actions">
            <Button buttonStyle="secondary" margin={false} onClick={start}>Move to another phone</Button>
            <Button buttonStyle="secondary" margin={false} onClick={attempt(async () => setCodes((await call('recovery-codes')).codes ?? []))}>Create new recovery codes</Button>
            {!required && <Button buttonStyle="secondary" margin={false} onClick={attempt(async () => { await call('disable'); goOn() })}>Turn off</Button>}
          </div>
        </>
      ) : (
        <>
          <p>To change accounts, roles, passwords or these settings, confirm that it is you.</p>
          <CodeForm label="6-digit code or recovery code" recovery action="Confirm" onCode={async (code) => { await call('verify', code); goOn() }} />
        </>
      )}
    </>
  )
}

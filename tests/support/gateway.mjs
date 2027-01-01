/**
 * A stand-in for SSLCommerz on this machine, for tests only. It speaks the same addresses and answers, and moves no money.
 *   node tests/support/gateway.mjs 4010
 */
import { createServer } from 'node:http'

export function startGateway(port) {
  /** Every session by transaction ID. Tests may change a record to imitate a problem. */
  const sessions = new Map()
  const state = { down: false }
  const json = (response, body) => response.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(body))
  const record = (session) => ({ status: 'VALID', tran_id: session.tran_id, val_id: `val-${session.tran_id}`, amount: session.total_amount, currency_type: 'BDT', currency_amount: session.total_amount, bank_tran_id: `bank-${session.tran_id}`, risk_level: '0', ...session.change })

  const server = createServer(async (request, response) => {
    const url = new URL(request.url, `http://127.0.0.1:${port}`)
    if (url.pathname === '/health') return json(response, { ok: true })
    if (state.down) return response.writeHead(503).end('{}')
    if (url.pathname === '/gwprocess/v4/api.php') {
      let body = ''
      for await (const chunk of request) body += chunk
      const session = { ...Object.fromEntries(new URLSearchParams(body)), paid: false }
      sessions.set(session.tran_id, session)
      return json(response, { status: 'SUCCESS', GatewayPageURL: `http://127.0.0.1:${port}/pay/${session.tran_id}` })
    }
    if (url.pathname === '/validator/api/validationserverAPI.php') {
      const session = sessions.get(url.searchParams.get('val_id')?.slice(4))
      return json(response, session?.paid ? record(session) : { status: 'INVALID_TRANSACTION' })
    }
    if (url.pathname === '/validator/api/merchantTransIDvalidationAPI.php') {
      const session = sessions.get(url.searchParams.get('tran_id'))
      return json(response, { APIConnect: 'DONE', no_of_trans_found: session?.paid ? 1 : 0, element: session?.paid ? [record(session)] : [] })
    }
    const [, page, id] = url.pathname.split('/')
    const session = sessions.get(id)
    if (page === 'mark-paid' && session) {
      session.paid = true
      return json(response, { ok: true })
    }
    if (page === 'pay' && session) {
      const form = (label, target, fields) => `<form method="post" action="${target}">${Object.entries(fields).map(([name, value]) => `<input type="hidden" name="${name}" value="${value}">`).join('')}<button>${label}</button></form>`
      response.writeHead(200, { 'Content-Type': 'text/html' })
      return response.end(`<!DOCTYPE html><title>Test payment</title><h1>Test payment of BDT ${session.total_amount}</h1>
        <button onclick="fetch('/mark-paid/${id}',{method:'POST'}).then(()=>document.forms[0].submit())">Pay</button>
        <div hidden>${form('', session.success_url, { status: 'VALID', tran_id: id, val_id: `val-${id}` })}</div>
        ${form('Fail', session.fail_url, { status: 'FAILED', tran_id: id })}${form('Cancel', session.cancel_url, { status: 'CANCELLED', tran_id: id })}`)
    }
    response.writeHead(404).end('{}')
  })
  return new Promise((resolve) => server.listen(port, '127.0.0.1', () => resolve({ sessions, state, close: () => new Promise((done) => { server.closeAllConnections(); server.close(done) }) })))
}
if (process.argv[1] === import.meta.filename) await startGateway(Number(process.argv[2] ?? 4010))

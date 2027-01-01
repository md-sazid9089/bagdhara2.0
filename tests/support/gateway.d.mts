export type Session = { paid: boolean; change?: object; tran_id: string; total_amount: string } & Record<string, unknown>
export function startGateway(port: number): Promise<{ sessions: Map<string, Session>; state: { down: boolean }; close: () => Promise<void> }>

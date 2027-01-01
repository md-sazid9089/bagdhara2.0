export function startBucket(port: number): Promise<{ objects: Map<string, { body: Buffer; type?: string }>; close: () => Promise<void> }>

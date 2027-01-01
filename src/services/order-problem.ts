/** A reason the customer can read and act on. */
export class OrderProblem extends Error {
  constructor(message: string, readonly status = 409) {
    super(message)
  }
}

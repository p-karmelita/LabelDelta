// Errors the caller can show to a person as written.

export class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = "ValidationError";
  }
}

export class NotFoundError extends Error {
  constructor(kind, id) {
    super(`${kind} ${id} was not found.`);
    this.name = "NotFoundError";
  }
}

export const isExpected = (error) =>
  error instanceof ValidationError || error instanceof NotFoundError;

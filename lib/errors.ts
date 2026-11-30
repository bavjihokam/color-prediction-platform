export class AppError extends Error {
  constructor(
    message: string,
    public readonly code = "BAD_REQUEST",
    public readonly status = 400,
  ) {
    super(message);
    this.name = "AppError";
  }
}

export function errorFromUnknown(error: unknown): { message: string; code: string } {
  if (error instanceof AppError) return { message: error.message, code: error.code };
  if (error instanceof Error) return { message: error.message, code: "ERROR" };
  return { message: "Something went wrong. Please try again.", code: "ERROR" };
}

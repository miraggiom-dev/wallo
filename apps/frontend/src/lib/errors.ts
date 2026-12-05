export function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error) return error.message;

  if (typeof error === "object" && error !== null && "message" in error) {
    const message = error.message;
    if (typeof message === "string") {
      return [
        message,
        "code" in error && typeof error.code === "string"
          ? `Código: ${error.code}`
          : null,
        "details" in error && typeof error.details === "string"
          ? error.details
          : null,
        "hint" in error && typeof error.hint === "string"
          ? `Pista: ${error.hint}`
          : null,
      ]
        .filter((part): part is string => part !== null)
        .join(" — ");
    }
  }

  return fallback;
}

/** What went wrong, for the messages the static site shows in the visitor's language. */
export type ErrorInfo =
  | { code: "unknown_cars"; cars: string[] }
  | { code: "no_common_version" }
  | { code: "no_entry"; version: string; cars: string[] };

export class ApiError extends Error {
  status: number | null;
  detail: string;
  info?: ErrorInfo;
  constructor(status: number | null, detail: string, info?: ErrorInfo) {
    super(detail);
    this.name = "ApiError";
    this.status = status;
    this.detail = detail;
    this.info = info;
  }
}

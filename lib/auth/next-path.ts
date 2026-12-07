/** Where the one-click LMS sign-in may go afterwards: a dashboard site page, else "/" (no open redirect). */
export function safeNext(next: string | null): string {
  return next && /^\/sites\/[a-z0-9]{8,64}(\/[a-z0-9-]*)?$/i.test(next) ? next : "/";
}

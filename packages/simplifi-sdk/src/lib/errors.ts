/**
 * Base error for all SDK errors.
 * Consumers can `catch (e) { if (e instanceof SimplifiError) … }` to handle
 * any SDK-level failure.
 */
export class SimplifiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SimplifiError';
  }
}

/** Login failure — invalid credentials or unexpected auth response. */
export class SimplifiAuthError extends SimplifiError {
  constructor(message: string) {
    super(message);
    this.name = 'SimplifiAuthError';
  }
}

/**
 * MFA was required but no `onMfaRequired` callback was provided,
 * or the MFA code was rejected.
 */
export class SimplifiMfaError extends SimplifiError {
  constructor(message: string) {
    super(message);
    this.name = 'SimplifiMfaError';
  }
}

/**
 * A non-2xx response from a data endpoint.
 * Carries the HTTP status and response body for debugging.
 */
export class SimplifiApiError extends SimplifiError {
  constructor(
    message: string,
    public readonly status: number,
    public readonly body: unknown,
  ) {
    super(message);
    this.name = 'SimplifiApiError';
  }
}

/**
 * The access token is expired and no refresh token is available,
 * or the refresh token itself has been rejected.
 * The consumer must re-authenticate.
 */
export class SimplifiTokenError extends SimplifiError {
  constructor(message: string) {
    super(message);
    this.name = 'SimplifiTokenError';
  }
}

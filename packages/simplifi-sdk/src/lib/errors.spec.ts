import { describe, it, expect } from 'vitest';
import {
  SimplifiError,
  SimplifiAuthError,
  SimplifiMfaError,
  SimplifiApiError,
  SimplifiTokenError,
} from './errors.js';

describe('SimplifiError', () => {
  it('should be an instance of Error', () => {
    const err = new SimplifiError('boom');
    expect(err).toBeInstanceOf(Error);
    expect(err).toBeInstanceOf(SimplifiError);
  });

  it('should have the correct name and message', () => {
    const err = new SimplifiError('something broke');
    expect(err.name).toBe('SimplifiError');
    expect(err.message).toBe('something broke');
  });
});

describe('SimplifiAuthError', () => {
  it('should extend SimplifiError', () => {
    const err = new SimplifiAuthError('bad creds');
    expect(err).toBeInstanceOf(SimplifiError);
    expect(err).toBeInstanceOf(Error);
  });

  it('should have the correct name', () => {
    const err = new SimplifiAuthError('invalid');
    expect(err.name).toBe('SimplifiAuthError');
    expect(err.message).toBe('invalid');
  });
});

describe('SimplifiMfaError', () => {
  it('should extend SimplifiError', () => {
    const err = new SimplifiMfaError('mfa needed');
    expect(err).toBeInstanceOf(SimplifiError);
  });

  it('should have the correct name', () => {
    const err = new SimplifiMfaError('no callback');
    expect(err.name).toBe('SimplifiMfaError');
    expect(err.message).toBe('no callback');
  });
});

describe('SimplifiApiError', () => {
  it('should extend SimplifiError', () => {
    const err = new SimplifiApiError('not found', 404, { error: 'nope' });
    expect(err).toBeInstanceOf(SimplifiError);
    expect(err).toBeInstanceOf(Error);
  });

  it('should carry status and body', () => {
    const body = { error: 'rate limited' };
    const err = new SimplifiApiError('too many requests', 429, body);
    expect(err.name).toBe('SimplifiApiError');
    expect(err.message).toBe('too many requests');
    expect(err.status).toBe(429);
    expect(err.body).toEqual(body);
  });

  it('should handle null body', () => {
    const err = new SimplifiApiError('server error', 500, null);
    expect(err.status).toBe(500);
    expect(err.body).toBeNull();
  });
});

describe('SimplifiTokenError', () => {
  it('should extend SimplifiError', () => {
    const err = new SimplifiTokenError('expired');
    expect(err).toBeInstanceOf(SimplifiError);
  });

  it('should have the correct name', () => {
    const err = new SimplifiTokenError('refresh failed');
    expect(err.name).toBe('SimplifiTokenError');
    expect(err.message).toBe('refresh failed');
  });
});

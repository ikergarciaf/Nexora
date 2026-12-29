import { afterEach, describe, expect, it } from 'vitest';
import { getAppUrl } from '../utils/appUrl.ts';

const originalNodeEnv = process.env.NODE_ENV;
const originalAppUrl = process.env.APP_URL;

afterEach(() => {
  if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
  else process.env.NODE_ENV = originalNodeEnv;
  if (originalAppUrl === undefined) delete process.env.APP_URL;
  else process.env.APP_URL = originalAppUrl;
});

describe('public application URL', () => {
  it('requires HTTPS in production and returns the canonical origin', () => {
    process.env.NODE_ENV = 'production';
    process.env.APP_URL = 'https://app.example.com/path';

    expect(getAppUrl()).toBe('https://app.example.com');
  });

  it('rejects insecure or invalid production URLs', () => {
    process.env.NODE_ENV = 'production';
    process.env.APP_URL = 'http://app.example.com';
    expect(getAppUrl()).toBeNull();

    process.env.APP_URL = 'not-a-url';
    expect(getAppUrl()).toBeNull();

    delete process.env.APP_URL;
    expect(getAppUrl()).toBeNull();
  });

  it('uses localhost only in development when no URL is configured', () => {
    process.env.NODE_ENV = 'development';
    delete process.env.APP_URL;

    expect(getAppUrl()).toBe('http://localhost:3000');
  });
});

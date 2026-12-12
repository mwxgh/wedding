import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

import { Controller, Get, Logger, Query, Req, Res } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

import type { CookieOptions, Request, Response } from 'express';

import { PrismaService } from '@repo/db/nest';
import type { AuthMethodsResponse } from '@repo/types';

import { config } from '../config';
import type { AdminPayload } from './auth.guard';

/** Holds `<state>.<PKCE verifier>` between the redirect to Google and its callback. */
const FLOW_COOKIE = 'wedding_google_flow';
const FLOW_TTL_MS = 10 * 60 * 1000;
const CALLBACK_PATH = '/admin/auth/google/callback';

const random = () => randomBytes(32).toString('base64url');
const sha256 = (value: string) =>
  createHash('sha256').update(value).digest('base64url');
const sameText = (a: string, b: string) =>
  a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

const enabled = () => !!(config.google.clientId && config.google.clientSecret);
const loginPage = () => `${config.webOrigins[0]}/admin/login`;
const flowCookie = (): CookieOptions => ({
  httpOnly: true,
  sameSite: 'lax',
  secure: config.publicApiUrl.startsWith('https:'),
  path: '/admin/auth/google',
});

function readCookie(req: Request, name: string): string | undefined {
  for (const part of req.headers.cookie?.split(';') ?? []) {
    const [key, ...value] = part.trim().split('=');
    if (key === name) return decodeURIComponent(value.join('='));
  }
}

/**
 * Sign in with Google (OAuth 2.0 code + PKCE, the client secret never leaves the api).
 * Only an email Google has verified that is already in `admin_users` gets in: no accounts are created.
 */
@Controller('admin/auth')
export class GoogleAuthController {
  private readonly logger = new Logger(GoogleAuthController.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  @Get('methods')
  methods(): AuthMethodsResponse {
    return { google: enabled() };
  }

  @Get('google')
  start(@Res() res: Response) {
    if (!enabled()) return res.redirect(`${loginPage()}?error=google_off`);
    const state = random();
    const verifier = random();
    const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    url.search = new URLSearchParams({
      client_id: config.google.clientId,
      redirect_uri: config.publicApiUrl + CALLBACK_PATH,
      response_type: 'code',
      scope: 'openid email',
      state,
      code_challenge: sha256(verifier),
      code_challenge_method: 'S256',
      prompt: 'select_account',
    }).toString();
    res.cookie(FLOW_COOKIE, `${state}.${verifier}`, {
      ...flowCookie(),
      maxAge: FLOW_TTL_MS,
    });
    res.redirect(url.toString());
  }

  @Get('google/callback')
  async callback(
    @Req() req: Request,
    @Res() res: Response,
    @Query('code') code: unknown,
    @Query('state') state: unknown,
  ) {
    const fail = (error: string) =>
      res.redirect(`${loginPage()}?error=${error}`);
    const [flowState, verifier] = (readCookie(req, FLOW_COOKIE) ?? '').split(
      '.',
    );
    res.clearCookie(FLOW_COOKIE, flowCookie());
    // Login CSRF: the callback must come back to the browser that started the flow
    if (
      !enabled() ||
      typeof state !== 'string' ||
      !flowState ||
      !verifier ||
      !sameText(state, flowState)
    )
      return fail('invalid_state');
    if (typeof code !== 'string') return fail('cancelled');

    let email: string;
    try {
      email = await this.googleEmail(code, verifier);
    } catch (err) {
      this.logger.warn(`Google sign-in failed: ${(err as Error).message}`);
      return fail('google_error');
    }
    if (!email) return fail('email_not_verified');

    const user = await this.prisma.adminUser.findFirst({
      where: { email: { equals: email, mode: 'insensitive' } },
    });
    if (!user) return fail('not_admin');
    const payload: AdminPayload = { sub: user.id, email: user.email };
    // Fragment: never sent to a server or written to access logs; the login page reads and clears it
    res.redirect(`${loginPage()}#token=${await this.jwt.signAsync(payload)}`);
  }

  /** The Google account's email, or '' when Google has not verified it. */
  private async googleEmail(code: string, verifier: string): Promise<string> {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        code_verifier: verifier,
        redirect_uri: config.publicApiUrl + CALLBACK_PATH,
        client_id: config.google.clientId,
        client_secret: config.google.clientSecret,
      }),
    });
    if (!tokenRes.ok) throw new Error(`token endpoint ${tokenRes.status}`);
    const { access_token } = (await tokenRes.json()) as {
      access_token?: string;
    };
    if (!access_token) throw new Error('no access_token');
    const infoRes = await fetch(
      'https://openidconnect.googleapis.com/v1/userinfo',
      { headers: { authorization: `Bearer ${access_token}` } },
    );
    if (!infoRes.ok) throw new Error(`userinfo ${infoRes.status}`);
    const info = (await infoRes.json()) as {
      email?: string;
      email_verified?: boolean;
    };
    return info.email_verified === true && info.email ? info.email : '';
  }
}

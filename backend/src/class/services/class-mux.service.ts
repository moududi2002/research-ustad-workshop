// backend/src/class/services/class-mux.service.ts
//
// Mux Video (https://www.mux.com): private class recordings.
//
//   MUX_TOKEN_ID / MUX_TOKEN_SECRET   API access token (Mux Video: read + write)
//   MUX_SIGNING_KEY_ID                signing key id (Settings > Signing Keys)
//   MUX_SIGNING_PRIVATE_KEY           that key's private key, as Mux shows it
//                                     (base64) - or the PEM text itself
//   MUX_PLAYBACK_RESTRICTION_ID       optional: domain lock (see createRestriction)
//   MUX_ALLOWED_DOMAINS               optional: comma list used for the domain lock
//   MUX_VIDEO_QUALITY                 optional: basic (default) | plus | premium
//   MUX_API_URL                       optional: only for tests
//
// Every video is created with a SIGNED playback policy: it plays only with a
// short lived token that this server signs for a logged in, enrolled student.
// No MP4 download file is created. The secrets never leave the server.

import * as crypto from 'crypto';
import * as http from 'http';
import * as https from 'https';

import { BadGatewayException, Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';

import { CLASS_ALLOWED_ORIGINS } from '../config/class.constants';

const TIMEOUT_MS = 15000;

export interface MuxUpload {
  id: string;
  url: string;
}

export interface MuxUploadInfo {
  status: 'waiting' | 'asset_created' | 'errored' | 'cancelled' | 'timed_out' | string;
  assetId: string | null;
  error: string | null;
}

export interface MuxAssetInfo {
  status: 'preparing' | 'ready' | 'errored' | string;
  duration: number | null;
  signedPlaybackId: string | null;
  error: string | null;
}

const b64url = (input: Buffer | string) =>
  Buffer.from(input).toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');

@Injectable()
export class ClassMuxService {
  private readonly logger = new Logger(ClassMuxService.name);

  /* ---------------------------------------------------------- settings */

  private env(name: string): string {
    return (process.env[name] || '').trim();
  }

  hasApi(): boolean {
    return !!(this.env('MUX_TOKEN_ID') && this.env('MUX_TOKEN_SECRET'));
  }

  private privateKey(): string {
    const raw = this.env('MUX_SIGNING_PRIVATE_KEY');

    if (!raw) return '';

    // Mux shows the key as base64 of the PEM file. The PEM itself also works
    // (with real new lines or written as \n).
    if (raw.includes('BEGIN')) return raw.replace(/\\n/g, '\n');

    return Buffer.from(raw, 'base64').toString('utf8');
  }

  hasSigning(): boolean {
    return !!(this.env('MUX_SIGNING_KEY_ID') && this.privateKey().includes('BEGIN'));
  }

  restrictionId(): string {
    return this.env('MUX_PLAYBACK_RESTRICTION_ID');
  }

  status() {
    return {
      api: this.hasApi(),
      signing: this.hasSigning(),
      domainLock: !!this.restrictionId(),
      quality: this.quality(),
    };
  }

  private quality(): string {
    const q = this.env('MUX_VIDEO_QUALITY').toLowerCase();

    return ['basic', 'plus', 'premium'].includes(q) ? q : 'basic';
  }

  // Throws a clear message while the server is not set up.
  assertReady() {
    if (!this.hasApi()) {
      throw new ServiceUnavailableException(
        'Mux is not set up. Add MUX_TOKEN_ID and MUX_TOKEN_SECRET to the server .env and restart.',
      );
    }

    if (!this.hasSigning()) {
      throw new ServiceUnavailableException(
        'Mux signing key is not set up. Add MUX_SIGNING_KEY_ID and MUX_SIGNING_PRIVATE_KEY to the server .env and restart.',
      );
    }
  }

  /* --------------------------------------------------------------- http */

  // Overridden in tests only.
  protected apiBase(): string {
    return (this.env('MUX_API_URL') || 'https://api.mux.com').replace(/\/$/, '');
  }

  private request(method: string, path: string, body?: unknown): Promise<any> {
    return new Promise((resolve, reject) => {
      const target = new URL(`${this.apiBase()}${path}`);
      const client = target.protocol === 'http:' ? http : https;
      const payload = body === undefined ? undefined : JSON.stringify(body);

      const request = client.request(
        target,
        {
          method,
          timeout: TIMEOUT_MS,
          headers: {
            Accept: 'application/json',
            Authorization:
              'Basic ' + Buffer.from(`${this.env('MUX_TOKEN_ID')}:${this.env('MUX_TOKEN_SECRET')}`).toString('base64'),
            ...(payload
              ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) }
              : {}),
          },
        },
        (response) => {
          const chunks: Buffer[] = [];
          let size = 0;

          response.on('data', (chunk: Buffer) => {
            size += chunk.length;
            if (size > 2 * 1024 * 1024) request.destroy(new Error('Answer too large'));
            else chunks.push(chunk);
          });

          response.on('end', () => {
            const status = response.statusCode ?? 0;
            const text = Buffer.concat(chunks).toString('utf8');
            let json: any = null;

            try {
              json = text ? JSON.parse(text) : null;
            } catch {
              json = null;
            }

            if (status >= 200 && status < 300) {
              resolve(json);
              return;
            }

            const message =
              json?.error?.messages?.join(' ') || json?.error?.message || `HTTP ${status}`;

            const error: any = new Error(message);
            error.muxStatus = status;
            reject(error);
          });

          response.on('error', reject);
        },
      );

      request.on('timeout', () => request.destroy(new Error('Mux did not answer in time')));
      request.on('error', reject);

      if (payload) request.write(payload);
      request.end();
    });
  }

  private async call(method: string, path: string, body?: unknown): Promise<any> {
    try {
      return await this.request(method, path, body);
    } catch (error: any) {
      // Never log the request (it can hold nothing secret, but stay safe).
      this.logger.warn(`Mux ${method} ${path.split('?')[0]} failed: ${error?.message ?? error}`);

      throw new BadGatewayException(`Mux said: ${error?.message ?? 'request failed'}`);
    }
  }

  /* ------------------------------------------------------------ uploads */

  // The browser uploads straight to Mux with the returned one time URL.
  async createUpload(origin: string): Promise<MuxUpload> {
    this.assertReady();

    const answer = await this.call('POST', '/video/v1/uploads', {
      cors_origin: origin,
      timeout: 6 * 60 * 60,
      new_asset_settings: {
        // signed: plays only with a token from this server.
        playback_policies: ['signed'],
        video_quality: this.quality(),
        // No mp4_support: no plain download file is made.
      },
    });

    const id = answer?.data?.id;
    const url = answer?.data?.url;

    if (typeof id !== 'string' || typeof url !== 'string') {
      throw new BadGatewayException('Mux gave an unexpected answer.');
    }

    return { id, url };
  }

  async getUpload(id: string): Promise<MuxUploadInfo> {
    this.assertReady();

    const data = (await this.call('GET', `/video/v1/uploads/${encodeURIComponent(id)}`))?.data ?? {};

    return {
      status: data.status ?? 'waiting',
      assetId: typeof data.asset_id === 'string' ? data.asset_id : null,
      error: data.error?.message ? String(data.error.message).slice(0, 300) : null,
    };
  }

  async getAsset(id: string): Promise<MuxAssetInfo> {
    this.assertReady();

    const data = (await this.call('GET', `/video/v1/assets/${encodeURIComponent(id)}`))?.data ?? {};
    const signed = (data.playback_ids ?? []).find((p: any) => p?.policy === 'signed');

    return {
      status: data.status ?? 'preparing',
      duration: typeof data.duration === 'number' ? Math.round(data.duration) : null,
      signedPlaybackId: signed?.id ?? null,
      error: Array.isArray(data.errors?.messages) ? data.errors.messages.join(' ').slice(0, 300) : null,
    };
  }

  // Deleting also frees one of the (10) stored videos of the free plan.
  async deleteAsset(id: string): Promise<void> {
    if (!this.hasApi()) return;

    try {
      await this.request('DELETE', `/video/v1/assets/${encodeURIComponent(id)}`);
    } catch (error: any) {
      if (error?.muxStatus === 404) return;

      throw new BadGatewayException(`Mux said: ${error?.message ?? 'delete failed'}`);
    }
  }

  /* ----------------------------------------------------- domain lock */

  allowedDomains(): string[] {
    const fromEnv = this.env('MUX_ALLOWED_DOMAINS')
      .split(',')
      .map((d) => d.trim().toLowerCase())
      .filter(Boolean);

    if (fromEnv.length) return Array.from(new Set(fromEnv)).slice(0, 10);

    const hosts = CLASS_ALLOWED_ORIGINS.map((o) => {
      try {
        return new URL(o).hostname.toLowerCase();
      } catch {
        return '';
      }
    }).filter((h) => h && h !== 'localhost');

    return Array.from(new Set(hosts));
  }

  // Creates the domain lock once. The returned id goes into the .env as
  // MUX_PLAYBACK_RESTRICTION_ID. Videos then play only on our own domains.
  async createRestriction(): Promise<{ id: string; domains: string[] }> {
    this.assertReady();

    const domains = this.allowedDomains();

    if (!domains.length) {
      throw new ServiceUnavailableException('No domain to allow. Set MUX_ALLOWED_DOMAINS in the .env.');
    }

    const answer = await this.call('POST', '/video/v1/playback-restrictions', {
      referrer: { allowed_domains: domains, allow_no_referrer: false },
    });

    const id = answer?.data?.id;

    if (typeof id !== 'string') throw new BadGatewayException('Mux gave an unexpected answer.');

    return { id, domains };
  }

  /* ------------------------------------------------------------ tokens */

  // Signs the playback token (RS256) with the private key. No library needed.
  signPlayback(playbackId: string, ttlSeconds: number): { token: string; expiresAt: number } {
    this.assertReady();

    const keyId = this.env('MUX_SIGNING_KEY_ID');
    const expiresAt = Math.floor(Date.now() / 1000) + Math.max(60, Math.floor(ttlSeconds));

    const payload: Record<string, unknown> = {
      sub: playbackId,
      aud: 'v',
      exp: expiresAt,
      kid: keyId,
    };

    if (this.restrictionId()) payload.playback_restriction_id = this.restrictionId();

    const head = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT', kid: keyId }));
    const body = b64url(JSON.stringify(payload));
    const signer = crypto.createSign('RSA-SHA256');

    signer.update(`${head}.${body}`);

    const signature = b64url(signer.sign(this.privateKey()));

    return { token: `${head}.${body}.${signature}`, expiresAt };
  }
}
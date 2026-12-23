import {
  Body,
  Controller,
  Get,
  Headers,
  HttpException,
  HttpStatus,
  Post,
} from '@nestjs/common';
import { CoachService } from './coach.service';

// Simple protections a real deployment needs: an API key header when
// API_KEY is set, and a per-user rate limit so one user cannot burn
// the budget.
const hits = new Map<string, number[]>();
const LIMIT = 20;
const WINDOW_MS = 60_000;

@Controller()
export class CoachController {
  constructor(private readonly coach: CoachService) {}

  @Get('health')
  health() {
    return { ok: true };
  }

  @Post('coach')
  async chat(
    @Body() body: { userId?: string; message?: string },
    @Headers('x-api-key') apiKey?: string,
  ) {
    if (process.env.API_KEY && apiKey !== process.env.API_KEY) {
      throw new HttpException('bad api key', HttpStatus.UNAUTHORIZED);
    }
    const userId = body.userId ?? 'anonymous';
    const now = Date.now();
    const recent = (hits.get(userId) ?? []).filter((t) => now - t < WINDOW_MS);
    if (recent.length >= LIMIT) {
      throw new HttpException('rate limit', HttpStatus.TOO_MANY_REQUESTS);
    }
    recent.push(now);
    hits.set(userId, recent);
    if (!body.message) {
      throw new HttpException('message required', HttpStatus.BAD_REQUEST);
    }
    return this.coach.chat(userId, body.message);
  }
}

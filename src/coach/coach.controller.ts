import {
  Body,
  Controller,
  Get,
  Headers,
  HttpException,
  HttpStatus,
  Post,
  Req,
} from '@nestjs/common';
import { CoachService } from './coach.service';

const hits = new Map<string, number[]>();
const LIMIT = 20;
const WINDOW_MS = 60_000;
const demoHits = new Map<string, number[]>();

@Controller()
export class CoachController {
  constructor(private readonly coach: CoachService) {}

  @Get()
  home() {
    return `<!doctype html><html><head><meta charset="utf-8">
<title>Coach API</title><style>
body{font-family:system-ui;max-width:640px;margin:40px auto;padding:0 16px;line-height:1.5}
textarea{width:100%;height:90px}button{padding:10px 18px;margin-top:8px}
#out{white-space:pre-wrap;background:#f4f4f4;padding:16px;margin-top:16px;border-radius:8px}
</style></head><body>
<h1>Leadership Coach API</h1>
<p>A NestJS API around my Mastra coach agent. Questions before advice, GROW underneath, escalation only when it must. Try it:</p>
<textarea id="msg">One of my team members keeps missing deadlines and I do not know how to bring it up</textarea>
<br><button onclick="ask()">Ask the coach</button>
<div id="out">The reply, tokens, latency and cost appear here.</div>
<script>
async function ask(){
  const out=document.getElementById('out');out.textContent='Thinking...';
  const r=await fetch('/demo',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({message:document.getElementById('msg').value})});
  const d=await r.json();
  out.textContent=d.reply?d.reply+'\\n\\n'+d.inputTokens+' in, '+d.outputTokens+' out, '+d.latencyMs+'ms, $'+d.costUsd.toFixed(6):JSON.stringify(d);
}
</script></body></html>`;
  }

  @Get('health')
  health() {
    return { ok: true };
  }

  @Post('demo')
  async demo(@Body() body: { message?: string }, @Req() req: any) {
    const ip = req.ip ?? 'unknown';
    const now = Date.now();
    const recent = (demoHits.get(ip) ?? []).filter((t) => now - t < 3_600_000);
    if (recent.length >= 5) {
      throw new HttpException('demo limit, try again in an hour', HttpStatus.TOO_MANY_REQUESTS);
    }
    recent.push(now);
    demoHits.set(ip, recent);
    if (!body.message) {
      throw new HttpException('message required', HttpStatus.BAD_REQUEST);
    }
    return this.coach.chat('demo', body.message.slice(0, 1000));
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

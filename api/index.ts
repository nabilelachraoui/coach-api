import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ExpressAdapter } from '@nestjs/platform-express';
import express from 'express';
import { AppModule } from '../src/app.module';

// Vercel runs this as a serverless function instead of a listening
// server. Build the Nest app once and reuse it across warm requests.
const server = express();
// Behind Vercel's proxy, trust it so req.ip is the visitor, not the proxy.
// The demo rate limit depends on that.
server.set('trust proxy', true);
let ready: Promise<void> | null = null;

function bootstrap() {
  if (!ready) {
    ready = (async () => {
      const app = await NestFactory.create(
        AppModule,
        new ExpressAdapter(server),
      );
      await app.init();
    })();
  }
  return ready;
}

export default async function handler(req: any, res: any) {
  await bootstrap();
  server(req, res);
}

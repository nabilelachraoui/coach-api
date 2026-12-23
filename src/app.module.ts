import { Module } from '@nestjs/common';
import { CoachController } from './coach/coach.controller';
import { CoachService } from './coach/coach.service';

@Module({
  controllers: [CoachController],
  providers: [CoachService],
})
export class AppModule {}

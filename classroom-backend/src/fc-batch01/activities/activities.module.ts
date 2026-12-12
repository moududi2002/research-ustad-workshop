// backend/src/fc-batch01/activities/activities.module.ts

import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { MongooseModule } from '@nestjs/mongoose';
import { ActivitiesController } from './activities.controller';
import { ActivitiesGateway } from './activities.gateway';
import { ActivitiesService } from './activities.service';
import {
  ActivityParticipant,
  ActivityParticipantSchema,
  ActivityResponse,
  ActivityResponseSchema,
  ActivitySession,
  ActivitySessionSchema,
} from './schemas/activity.schemas';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: ActivitySession.name, schema: ActivitySessionSchema },
      { name: ActivityResponse.name, schema: ActivityResponseSchema },
      { name: ActivityParticipant.name, schema: ActivityParticipantSchema },
    ]),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({ secret: config.get<string>('jwt.secret') }),
    }),
  ],
  controllers: [ActivitiesController],
  providers: [ActivitiesService, ActivitiesGateway],
})
export class FcBatch01ActivitiesModule {}

// backend/src/fc-batch01/icebreaker/icebreaker.module.ts

import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { MongooseModule } from '@nestjs/mongoose';
import { IcebreakerController } from './icebreaker.controller';
import { IcebreakerGateway } from './icebreaker.gateway';
import { IcebreakerService } from './icebreaker.service';
import {
  IcebreakerSession,
  IcebreakerSessionSchema,
} from './schemas/icebreaker-session.schema';
import {
  IcebreakerResponse,
  IcebreakerResponseSchema,
} from './schemas/icebreaker-response.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: IcebreakerSession.name, schema: IcebreakerSessionSchema },
      { name: IcebreakerResponse.name, schema: IcebreakerResponseSchema },
    ]),
    // Same secret as AuthModule — used to verify admin sockets.
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get<string>('jwt.secret'),
      }),
    }),
  ],
  controllers: [IcebreakerController],
  providers: [IcebreakerService, IcebreakerGateway],
})
export class FcBatch01IcebreakerModule {}

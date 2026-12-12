// classroom-backend/src/fc-batch01/access/classroom-access.module.ts

import { Global, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { ClassroomAccessGuard } from './classroom-access.guard';
import { ClassroomAccessService } from './classroom-access.service';

@Global()
@Module({
  imports: [
    // Same secret as AuthModule — the old admin token is still accepted.
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({ secret: config.get<string>('jwt.secret') }),
    }),
  ],
  providers: [ClassroomAccessService, ClassroomAccessGuard],
  exports: [ClassroomAccessService, ClassroomAccessGuard],
})
export class ClassroomAccessModule {}

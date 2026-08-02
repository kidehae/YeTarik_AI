// // import { Module } from '@nestjs/common';
// // import { PassportModule } from '@nestjs/passport';
// // import { JwtStrategy } from './jwt.strategy';

// // @Module({
// //   imports: [PassportModule.register({ defaultStrategy: 'jwt' })],
// //   providers: [JwtStrategy],
// //   exports: [PassportModule, JwtStrategy],
// // })
// // export class AuthModule {}


// import { Module } from '@nestjs/common';
// import { PassportModule } from '@nestjs/passport';
// import { JwtStrategy } from './jwt.strategy';
// import { UserController } from './user.controller';

// @Module({
//   imports: [PassportModule.register({ defaultStrategy: 'jwt' })],
//   controllers: [UserController],
//   providers: [JwtStrategy],
//   exports: [PassportModule, JwtStrategy],
// })
// export class AuthModule {}

import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { JwtStrategy } from './jwt.strategy';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { SupabaseModule } from '../supabase/supabase.module';

@Module({
  imports: [
    PassportModule.register({ defaultStrategy: 'jwt' }),
    SupabaseModule,
  ],
  controllers: [AuthController],
  providers: [JwtStrategy, AuthService],
  exports: [PassportModule, JwtStrategy, AuthService],
})
export class AuthModule {}
import type { JwtPayload } from 'src/modules/auth/dto/jwt-payload.dto';

declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: JwtPayload;
    refreshTokens: false;
  }
}

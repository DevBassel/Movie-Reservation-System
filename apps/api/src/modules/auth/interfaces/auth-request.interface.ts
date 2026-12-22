import type { NodeRequest } from '@nestjs/platform-node';
import type { JwtPayload } from 'src/modules/auth/dto/jwt-payload.dto';

export type AuthRequest = NodeRequest & {
  user: JwtPayload;
};

declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: JwtPayload;
    refreshTokens: false;
  }
}

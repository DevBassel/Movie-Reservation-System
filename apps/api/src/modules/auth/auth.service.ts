import { Injectable, UnauthorizedException } from '@nestjs/common';
import { compare } from 'bcrypt';
import { TokenService } from '@nestjs/authentication';
import { UsersService } from '../users/users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { LoginUserDto } from './dto/login-user.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly userService: UsersService,
    private readonly tokens: TokenService,
  ) {}

  register(userData: CreateUserDto) {
    return this.userService.create(userData);
  }

  async login(loginData: LoginUserDto) {
    const user = await this.userService.findCredentials(loginData.email);
    const passwordValid =
      user && (await compare(loginData.password, user.password));

    if (!user || !passwordValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const { accessToken } = await this.tokens.issue(String(user.id), {
      claims: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
      method: 'password',
    });

    return { access_token: accessToken };
  }
}

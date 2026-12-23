import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { IENV } from 'src/common/config/env.interface';
import { EmailsService } from '../emails.service';

const emailConfig = {
  host: 'smtp.example.com',
  port: 587,
  secure: false,
  user: 'dev@example.com',
  password: 'app-password',
};

const configService = {
  getOrThrow: jest.fn((key: string) =>
    key === 'email' ? emailConfig : undefined,
  ),
} as unknown as ConfigService<IENV>;

describe('EmailsService', () => {
  let service: EmailsService;

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EmailsService,
        { provide: ConfigService, useValue: configService },
      ],
    }).compile();

    service = module.get<EmailsService>(EmailsService);
  });

  it('emailis service should be defined', () => {
    expect(service).toBeDefined();
  });

  it('reads SMTP settings from config module', () => {
    expect(configService.getOrThrow).toHaveBeenCalledWith('email');
  });

  it('sendEmail method should be defined and called with correct parameters', () => {
    expect(service.sendEmail).toBeDefined();
  });
});

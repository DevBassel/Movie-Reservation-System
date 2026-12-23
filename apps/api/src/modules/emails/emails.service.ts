import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer from 'nodemailer';
import { IEmail, IENV } from 'src/common/config/env.interface';
import { sendEmail } from './interfaces/send-email.interface';

@Injectable()
export class EmailsService {
  private readonly config: IEmail;
  private readonly transporter: nodemailer.Transporter;

  constructor(configService: ConfigService<IENV>) {
    this.config = configService.getOrThrow<IEmail>('email');
    this.transporter = nodemailer.createTransport({
      host: this.config.host,
      port: this.config.port,
      secure: this.config.secure,
      auth:
        this.config.user && this.config.password
          ? { user: this.config.user, pass: this.config.password }
          : undefined,
    });
  }

  sendEmail(data: sendEmail) {
    this.transporter.sendMail(
      {
        from: this.config.user,
        ...data,
      },
      (err, info) => {
        if (err) console.log(err);

        console.log(info);
      },
    );
  }
}

import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer from 'nodemailer';
import { IEmail, IENV } from 'src/common/config/env.interface';
import { sendEmail } from './interfaces/send-email.interface';

@Injectable()
export class EmailsService {
  private readonly transporter: nodemailer.Transporter;

  constructor(private readonly config: ConfigService<IENV>) {
    const { host, port, secure, password, user } =
      this.config.getOrThrow<IEmail>('email');
    this.transporter = nodemailer.createTransport({
      host,
      port: port,
      secure: secure,
      auth: user && password ? { user: user, pass: password } : undefined,
    });
  }

  sendEmail(data: sendEmail) {
    this.transporter.sendMail(
      {
        from: this.config.getOrThrow<IEmail>('email').user,
        ...data,
      },
      (err, info) => {
        if (err) console.log(err);

        console.log(info);
      },
    );
  }
}

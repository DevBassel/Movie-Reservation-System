import { renderEmailTemplate } from './email-renderer';

export const JoinUserTemp = (name: string) =>
  renderEmailTemplate('join-user', {
    title: 'Welcome to Movie Reservation',
    preheader: `Welcome, ${name}! Your account is ready.`,
    name,
  });

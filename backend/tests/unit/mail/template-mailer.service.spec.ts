import { ConfigService } from '@nestjs/config';
import * as fs from 'fs/promises';
import * as nodemailer from 'nodemailer';
import { TemplateMailerService } from '@/mail/template-mailer.service';

jest.mock('nodemailer', () => ({ createTransport: jest.fn() }));
jest.mock('fs/promises', () => ({ readFile: jest.fn() }));

function configWith(values: Record<string, unknown>): ConfigService {
  return {
    get: jest.fn((key: string, fallback?: unknown) => (key in values ? values[key] : fallback)),
  } as unknown as ConfigService;
}

describe('TemplateMailerService', () => {
  const sendMail = jest.fn().mockResolvedValue({ messageId: 'abc' });
  const createTransport = nodemailer.createTransport as jest.Mock;
  const readFile = fs.readFile as unknown as jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
    createTransport.mockReturnValue({ sendMail });
    readFile.mockResolvedValue('<p>Olá {{name}}</p>');
  });

  it('configura SMTP seguro com autenticação quando a porta é 465', () => {
    new TemplateMailerService(
      configWith({ SMTP_HOST: 'smtp.test', SMTP_PORT: 465, SMTP_USER: 'u@test', SMTP_PASSWORD: 'x' }),
    );

    expect(createTransport).toHaveBeenCalledWith({
      host: 'smtp.test',
      port: 465,
      secure: true,
      auth: { user: 'u@test', pass: 'x' },
    });
  });

  it('usa porta 587 sem autenticação quando não há usuário e senha', () => {
    new TemplateMailerService(configWith({ SMTP_HOST: 'smtp.test' }));

    expect(createTransport).toHaveBeenCalledWith({
      host: 'smtp.test',
      port: 587,
      secure: false,
      auth: undefined,
    });
  });

  it('renderiza o template e envia com o remetente padrão', async () => {
    const service = new TemplateMailerService(configWith({ SMTP_FROM: 'suporte@qualact.test' }));

    await service.sendMail({
      to: 'pessoa@test',
      subject: 'Assunto',
      template: 'reset-password',
      context: { name: 'Ana' },
    });

    expect(readFile).toHaveBeenCalledWith(expect.stringMatching(/reset-password\.hbs$/), 'utf8');
    expect(sendMail).toHaveBeenCalledWith({
      to: 'pessoa@test',
      subject: 'Assunto',
      from: '"Equipe de Suporte - QuaLact" <suporte@qualact.test>',
      html: '<p>Olá Ana</p>',
    });
  });

  it('reaproveita o template compilado nas próximas chamadas', async () => {
    const service = new TemplateMailerService(configWith({}));
    readFile.mockResolvedValue('<p>Sem variáveis</p>');

    await service.sendMail({ to: 'a@test', subject: 's', template: 'aviso' });
    await service.sendMail({ to: 'b@test', subject: 's', template: 'aviso' });

    expect(readFile).toHaveBeenCalledTimes(1);
    expect(sendMail).toHaveBeenLastCalledWith(
      expect.objectContaining({ from: '"Equipe de Suporte - QuaLact" <noreply@qualeider.test>' }),
    );
  });
});

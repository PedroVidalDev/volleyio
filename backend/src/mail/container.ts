import { container } from 'tsyringe';

import { MailService } from './services/mail.service.js';

container.registerSingleton(MailService);

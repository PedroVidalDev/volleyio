import { container } from 'tsyringe';

import { PasswordResetTokenRepository } from './repositories/passwordResetToken.repository.js';
import { AuthService } from './services/auth.service.js';
import { PasswordResetService } from './services/passwordReset.service.js';

container.registerSingleton(AuthService);
container.registerSingleton(PasswordResetTokenRepository);
container.registerSingleton(PasswordResetService);

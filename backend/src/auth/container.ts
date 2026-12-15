import { container } from 'tsyringe';

import { AuthService } from './services/auth.service.js';

container.registerSingleton(AuthService);

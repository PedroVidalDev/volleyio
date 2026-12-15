import { container } from 'tsyringe';

import { UserRepository } from './repositories/user.repository.js';
import { UserService } from './services/user.service.js';

container.registerSingleton(UserRepository);
container.registerSingleton(UserService);

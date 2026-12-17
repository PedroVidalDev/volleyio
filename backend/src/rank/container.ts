import { container } from 'tsyringe';

import { RankRepository } from './repositories/rank.repository.js';
import { RankService } from './services/rank.service.js';

container.registerSingleton(RankRepository);
container.registerSingleton(RankService);

import { container } from 'tsyringe';

import { FriendEvents } from './events/friendEvents.js';
import { FriendshipRepository } from './repositories/friendship.repository.js';
import { FriendService } from './services/friend.service.js';

container.registerSingleton(FriendEvents);
container.registerSingleton(FriendshipRepository);
container.registerSingleton(FriendService);

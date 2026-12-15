import { container } from 'tsyringe';

import { prisma } from './client.js';

export const PRISMA_CLIENT = 'PrismaClient';

container.registerInstance(PRISMA_CLIENT, prisma);

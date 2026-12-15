import { PrismaClient } from '@prisma/client';

/** Single PrismaClient for the whole process. */
export const prisma = new PrismaClient();

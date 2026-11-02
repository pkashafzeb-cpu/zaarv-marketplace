import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export const logAdminAction = async (adminId: string, action: string, targetId?: string, details?: any) => {
    try {
        await prisma.auditLog.create({
            data: {
                adminId,
                action,
                targetId,
                details: details ? JSON.stringify(details) : null
            }
        });
    } catch (error) {
        console.error('Failed to log admin action:', error);
        // We typically don't throw here to avoid failing the main request if logging fails, 
        // but in strict compliance, you might want to.
    }
};

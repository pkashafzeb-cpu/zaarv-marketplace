import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { logAdminAction } from '../utils/audit.util';
import path from 'path';
import fs from 'fs';

const prisma = new PrismaClient();

// Get the logged-in seller's KYC status
export const getMyKYCStatus = async (req: Request, res: Response) => {
  try {
    const sellerId = req.user!.userId;
    const kyc = await prisma.kYCVerification.findUnique({
      where: { sellerId }
    });
    
    if (!kyc) {
      return res.status(200).json({ success: true, data: { status: 'NOT_SUBMITTED' } });
    }
    
    return res.status(200).json({ success: true, data: kyc });
  } catch (error) {
    console.error('Error fetching KYC status:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Seller submits KYC
export const submitKYC = async (req: Request, res: Response) => {
  try {
    const { fullName, phoneNumber, address, city, province, bankAccountName, bankAccountNumber, bankName } = req.body;
    const files = req.files as { [fieldname: string]: Express.Multer.File[] };
    const cnicFrontUrl = files?.['cnicFront']?.[0] ? `/uploads/kyc/${files['cnicFront'][0].filename}` : req.body.cnicFrontUrl;
    const cnicBackUrl = files?.['cnicBack']?.[0] ? `/uploads/kyc/${files['cnicBack'][0].filename}` : req.body.cnicBackUrl;
    const utilityBillUrl = files?.['utilityBill']?.[0] ? `/uploads/kyc/${files['utilityBill'][0].filename}` : req.body.utilityBillUrl;
    const sellerId = req.user!.userId;

    const kycData = {
      fullName,
      phoneNumber,
      address,
      city,
      province,
      cnicFrontUrl,
      cnicBackUrl,
      utilityBillUrl,
      bankAccountName,
      bankAccountNumber,
      bankName,
      status: 'PENDING' as const
    };

    const kyc = await prisma.kYCVerification.upsert({
      where: { sellerId },
      update: kycData,
      create: { sellerId, ...kycData }
    });

    return res.status(200).json({ success: true, data: kyc });
  } catch (error) {
    console.error('Error submitting KYC:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Admin views pending KYC
export const getPendingKYC = async (req: Request, res: Response) => {
  try {
    const records = await prisma.kYCVerification.findMany({
      where: { status: { in: ['PENDING', 'UNDER_REVIEW', 'REQUEST_INFO'] } },
      include: { 
        seller: { 
          select: { 
            id: true,
            email: true, 
            firstName: true, 
            lastName: true,
            createdAt: true,
            store: {
              select: {
                name: true,
                description: true
              }
            }
          } 
        } 
      }
    });
    return res.status(200).json({ success: true, data: records });
  } catch (error) {
    console.error('Error fetching KYC records:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Admin updates KYC status
export const updateKYCStatus = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { status, adminNotes } = req.body;

    const validStatuses = ['PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'REQUEST_INFO', 'SUSPENDED'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ success: false, error: 'Invalid status' });
    }

    const kyc = await prisma.kYCVerification.update({
      where: { id },
      data: { status, adminNotes }
    });

    await logAdminAction(req.user!.userId, `UPDATE_KYC_${status}`, kyc.sellerId, { adminNotes });

    return res.status(200).json({ success: true, data: kyc });
  } catch (error) {
    console.error('Error updating KYC:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Secure KYC file serving - only ADMIN or the owning SELLER can view
export const serveKYCFile = async (req: Request, res: Response) => {
  try {
    const { filename } = req.params;
    const userId = req.user!.userId;
    const userRole = req.user!.role;

    // Find which KYC record this file belongs to
    const kyc = await prisma.kYCVerification.findFirst({
      where: {
        OR: [
          { cnicFrontUrl: { contains: filename } },
          { cnicBackUrl: { contains: filename } },
          { utilityBillUrl: { contains: filename } }
        ]
      }
    });

    if (!kyc) {
      return res.status(404).json({ success: false, error: 'File not found' });
    }

    // Authorization: only the owning seller or an admin can view
    if (userRole !== 'ADMIN' && kyc.sellerId !== userId) {
      return res.status(403).json({ success: false, error: 'Forbidden: You cannot access this document' });
    }

    const filePath = path.join(__dirname, '../../storage/kyc', filename);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ success: false, error: 'File not found on disk' });
    }

    return res.sendFile(filePath);
  } catch (error) {
    console.error('Error serving KYC file:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

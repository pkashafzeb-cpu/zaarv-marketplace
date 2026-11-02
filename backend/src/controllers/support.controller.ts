import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Customer or Seller creates a support ticket
export const createTicket = async (req: Request, res: Response) => {
  try {
    const userId = req.user!.userId;
    const { category, description, evidenceUrl } = req.body;

    if (!category || !description) {
      return res.status(400).json({ success: false, error: 'Category and description are required' });
    }

    const ticket = await prisma.supportTicket.create({
      data: { userId, category, description, evidenceUrl }
    });

    return res.status(201).json({ success: true, data: ticket });
  } catch (error) {
    console.error('Error creating ticket:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// User views their own tickets
export const getMyTickets = async (req: Request, res: Response) => {
  try {
    const userId = req.user!.userId;
    const tickets = await prisma.supportTicket.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' }
    });
    return res.status(200).json({ success: true, data: tickets });
  } catch (error) {
    console.error('Error fetching tickets:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Admin views all tickets
export const getAllTickets = async (req: Request, res: Response) => {
  try {
    const tickets = await prisma.supportTicket.findMany({
      include: { user: { select: { email: true, role: true } } },
      orderBy: { createdAt: 'desc' }
    });
    return res.status(200).json({ success: true, data: tickets });
  } catch (error) {
    console.error('Error fetching all tickets:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Admin updates ticket status
export const updateTicketStatus = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const ticket = await prisma.supportTicket.update({
      where: { id },
      data: { status }
    });

    return res.status(200).json({ success: true, data: ticket });
  } catch (error) {
    console.error('Error updating ticket:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

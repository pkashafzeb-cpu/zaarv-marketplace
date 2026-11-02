import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Get attributes for a specific category
export const getCategoryAttributes = async (req: Request, res: Response) => {
  try {
    const { categoryId } = req.params;
    const attributes = await prisma.categoryAttribute.findMany({
      where: { categoryId },
      orderBy: { displayOrder: 'asc' }
    });
    return res.status(200).json({ success: true, data: attributes });
  } catch (error) {
    console.error('Error fetching category attributes:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Admin adds an attribute to a category
export const createCategoryAttribute = async (req: Request, res: Response) => {
  try {
    const { categoryId } = req.params;
    const { name, type, options, isRequired, displayOrder, isFilterable } = req.body;

    if (!name) {
      return res.status(400).json({ success: false, error: 'Attribute name is required' });
    }

    const attribute = await prisma.categoryAttribute.create({
      data: {
        categoryId,
        name,
        type: type || 'TEXT',
        options: options || [],
        isRequired: Boolean(isRequired),
        displayOrder: displayOrder ? parseInt(displayOrder) : 0,
        isFilterable: isFilterable !== undefined ? Boolean(isFilterable) : true
      }
    });

    return res.status(201).json({ success: true, data: attribute });
  } catch (error) {
    console.error('Error creating category attribute:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Admin deletes an attribute
export const deleteCategoryAttribute = async (req: Request, res: Response) => {
  try {
    const { attributeId } = req.params;
    await prisma.categoryAttribute.delete({ where: { id: attributeId } });
    return res.status(200).json({ success: true, message: 'Attribute deleted successfully' });
  } catch (error) {
    console.error('Error deleting category attribute:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

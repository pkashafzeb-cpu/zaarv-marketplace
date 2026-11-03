import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Get all active categories (Public)
export const getCategories = async (req: Request, res: Response) => {
  try {
    const categories = await prisma.category.findMany({
      where: { isActive: true },
      include: {
        children: true // Include subcategories
      }
    });
    return res.status(200).json({ success: true, data: categories });
  } catch (error) {
    console.error('Error fetching categories:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Create a new category (Admin only)
export const createCategory = async (req: Request, res: Response) => {
  try {
    const { name, description, parentId } = req.body;

    if (!name) {
      return res.status(400).json({ success: false, error: 'Category name is required' });
    }

    const category = await prisma.category.create({
      data: {
        name,
        description,
        parentId
      }
    });

    return res.status(201).json({ success: true, data: category });
  } catch (error) {
    console.error('Error creating category:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Update a category (Admin only)
export const updateCategory = async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const { name, description, isActive, parentId } = req.body;

    const category = await prisma.category.update({
      where: { id },
      data: {
        name,
        description,
        isActive,
        parentId
      }
    });

    return res.status(200).json({ success: true, data: category });
  } catch (error) {
    console.error('Error updating category:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Delete a category (Admin only)
export const deleteCategory = async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const productCount = await prisma.product.count({ where: { categoryId: id } });
    if (productCount > 0) {
      return res.status(400).json({ 
        success: false, 
        error: `Cannot delete category: ${productCount} product(s) are assigned to it. Please reassign or remove the products first.` 
      });
    }

    await prisma.category.delete({
      where: { id }
    });

    return res.status(200).json({ success: true, message: 'Category deleted successfully' });
  } catch (error) {
    console.error('Error deleting category:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

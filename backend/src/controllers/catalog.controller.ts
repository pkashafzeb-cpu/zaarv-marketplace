import { Request, Response } from 'express';
import { PrismaClient, ProductStatus } from '@prisma/client';

const prisma = new PrismaClient();

// Advanced Search & Filter for Marketplace Products (Public)
export const advancedSearchProducts = async (req: Request, res: Response) => {
  try {
    const {
      q,
      search,
      categoryId,
      sellerId,
      minPrice,
      maxPrice,
      inStock,
      condition,
      minRating,
      sortBy = 'newest',
      page = '1',
      limit = '20'
    } = req.query;

    const searchTerm = (q || search || '') as string;
    const pageNum = Math.max(1, parseInt(page as string) || 1);
    const limitNum = Math.max(1, Math.min(60, parseInt(limit as string) || 20));
    const skip = (pageNum - 1) * limitNum;

    const where: any = {
      status: 'PUBLISHED' as ProductStatus
    };

    // Text search in title, description, or tags
    if (searchTerm.trim()) {
      const term = searchTerm.trim();
      where.OR = [
        { title: { contains: term, mode: 'insensitive' } },
        { description: { contains: term, mode: 'insensitive' } },
        { tags: { has: term.toLowerCase() } }
      ];
    }

    // Category filter (supports either Category UUID or Category Name slug)
    const categoryParam = ((categoryId || (req.query as any).category) as string) || '';
    if (categoryParam && categoryParam !== 'ALL') {
      const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(categoryParam);
      if (isUUID) {
        where.categoryId = categoryParam;
      } else {
        where.category = {
          name: { contains: categoryParam, mode: 'insensitive' }
        };
      }
    }

    // Seller filter
    if (sellerId && sellerId !== 'ALL') {
      where.sellerId = sellerId as string;
    }

    // Condition filter
    if (condition && condition !== 'ALL') {
      where.condition = condition as any;
    }

    // Price range filter
    if (minPrice !== undefined || maxPrice !== undefined) {
      where.priceCents = {};
      if (minPrice !== undefined && minPrice !== '') {
        const minCents = Math.round(parseFloat(minPrice as string) * 100);
        if (!isNaN(minCents)) where.priceCents.gte = minCents;
      }
      if (maxPrice !== undefined && maxPrice !== '') {
        const maxCents = Math.round(parseFloat(maxPrice as string) * 100);
        if (!isNaN(maxCents)) where.priceCents.lte = maxCents;
      }
      if (Object.keys(where.priceCents).length === 0) {
        delete where.priceCents;
      }
    }

    // Stock availability filter
    if (inStock === 'true') {
      where.stock = { gt: 0 };
    }

    // Sort order
    let orderBy: any = { createdAt: 'desc' };
    if (sortBy === 'price_asc') orderBy = { priceCents: 'asc' };
    if (sortBy === 'price_desc') orderBy = { priceCents: 'desc' };
    if (sortBy === 'newest') orderBy = { createdAt: 'desc' };
    if (sortBy === 'popular') orderBy = { orderItems: { _count: 'desc' } };

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        orderBy,
        skip,
        take: limitNum,
        include: {
          category: { select: { id: true, name: true } },
          seller: {
            select: {
              id: true,
              store: { select: { name: true, logoUrl: true } }
            }
          },
          reviews: {
            where: { isModerated: false },
            select: { rating: true }
          },
          _count: {
            select: { reviews: true, orderItems: true }
          }
        }
      }),
      prisma.product.count({ where })
    ]);

    // Calculate average rating per product and filter by minRating if specified
    const enrichedProducts = products.map((p) => {
      const activeReviews = p.reviews || [];
      const avgRating = activeReviews.length > 0
        ? Number((activeReviews.reduce((sum, r) => sum + r.rating, 0) / activeReviews.length).toFixed(1))
        : 0;

      return {
        ...p,
        averageRating: avgRating,
        reviewCount: activeReviews.length
      };
    });

    let finalProducts = enrichedProducts;
    if (minRating) {
      const targetRating = parseFloat(minRating as string);
      if (!isNaN(targetRating) && targetRating > 0) {
        finalProducts = enrichedProducts.filter(p => p.averageRating >= targetRating);
      }
    }

    return res.status(200).json({
      success: true,
      data: finalProducts,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum) || 1
      }
    });
  } catch (error) {
    console.error('Error searching products:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Browse published products (Standard Catalog)
export const browseProducts = async (req: Request, res: Response) => {
  return advancedSearchProducts(req, res);
};

// Get single product detail (Public)
export const getProductDetail = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const product = await prisma.product.findUnique({
      where: { id: id as string },
      include: {
        category: { select: { id: true, name: true } },
        seller: {
          select: {
            id: true,
            store: {
              select: {
                id: true,
                name: true,
                logoUrl: true,
                bannerUrl: true,
                description: true,
                status: true
              }
            }
          }
        },
        shippingProfile: true,
        returnProfile: true,
        variants: {
          where: { isActive: true },
          select: { id: true, sku: true, priceCents: true, stock: true, options: true, imageUrl: true, isActive: true }
        },
        reviews: {
          where: { isModerated: false },
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            rating: true,
            text: true,
            photoUrl: true,
            helpfulCount: true,
            createdAt: true,
            user: { select: { firstName: true } }
          }
        }
      }
    });

    if (!product || product.status !== 'PUBLISHED') {
      return res.status(404).json({ success: false, error: 'Product not found' });
    }

    // Default shipping / return profile fallback
    let shippingProfile = product.shippingProfile;
    if (!shippingProfile && product.sellerId) {
      shippingProfile = await prisma.shippingProfile.findFirst({
        where: { sellerId: product.sellerId, isDefault: true }
      });
    }

    let returnProfile = product.returnProfile;
    if (!returnProfile && product.sellerId) {
      returnProfile = await prisma.returnProfile.findFirst({
        where: { sellerId: product.sellerId, isDefault: true }
      });
    }

    // Average rating
    const activeReviews = product.reviews || [];
    const avgRating = activeReviews.length > 0
      ? Number((activeReviews.reduce((sum, r) => sum + r.rating, 0) / activeReviews.length).toFixed(1))
      : 0;

    return res.status(200).json({ 
      success: true, 
      data: {
        ...product,
        averageRating: avgRating,
        reviewCount: activeReviews.length,
        shippingProfile,
        returnProfile
      } 
    });
  } catch (error) {
    console.error('Error fetching product detail:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Get a seller's public storefront page (Public)
export const getStorePublic = async (req: Request, res: Response) => {
  try {
    const { sellerId } = req.params;
    const { categoryId, search, sortBy = 'newest', page = '1', limit = '24' } = req.query;

    const pageNum = Math.max(1, parseInt(page as string) || 1);
    const limitNum = Math.max(1, Math.min(60, parseInt(limit as string) || 24));
    const skip = (pageNum - 1) * limitNum;

    // Find store by sellerId or store id
    let store = await prisma.store.findFirst({
      where: {
        OR: [
          { sellerId: sellerId as string },
          { id: sellerId as string }
        ]
      },
      include: {
        seller: {
          select: {
            id: true,
            createdAt: true
          }
        }
      }
    });

    if (!store) {
      const sellerUser = await prisma.user.findFirst({
        where: { id: sellerId as string, role: 'SELLER', isActive: true },
        select: { id: true, createdAt: true }
      });
      if (!sellerUser) {
        return res.status(404).json({ success: false, error: 'Store not found' });
      }
      store = {
        id: sellerUser.id,
        sellerId: sellerUser.id,
        name: 'Independent Maker',
        description: 'Verified independent merchant on ZAARVE.',
        logoUrl: null,
        bannerUrl: null,
        isActive: true,
        createdAt: sellerUser.createdAt,
        updatedAt: sellerUser.createdAt,
        seller: sellerUser
      } as any;
    }

    // Filter products within store
    const productWhere: any = {
      sellerId: store.sellerId,
      status: 'PUBLISHED'
    };

    if (categoryId && categoryId !== 'ALL') {
      productWhere.categoryId = categoryId as string;
    }

    if (search && (search as string).trim()) {
      const term = (search as string).trim();
      productWhere.OR = [
        { title: { contains: term, mode: 'insensitive' } },
        { description: { contains: term, mode: 'insensitive' } }
      ];
    }

    let orderBy: any = { createdAt: 'desc' };
    if (sortBy === 'price_asc') orderBy = { priceCents: 'asc' };
    if (sortBy === 'price_desc') orderBy = { priceCents: 'desc' };

    const [products, totalProducts, defaultShippingProfile, defaultReturnProfile, sellerReviews] = await Promise.all([
      prisma.product.findMany({
        where: productWhere,
        orderBy,
        skip,
        take: limitNum,
        include: {
          category: { select: { id: true, name: true } },
          reviews: { where: { isModerated: false }, select: { rating: true } }
        }
      }),
      prisma.product.count({ where: productWhere }),
      prisma.shippingProfile.findFirst({ where: { sellerId: store.sellerId, isDefault: true } }),
      prisma.returnProfile.findFirst({ where: { sellerId: store.sellerId, isDefault: true } }),
      prisma.review.findMany({
        where: {
          product: { sellerId: store.sellerId },
          isModerated: false
        },
        select: { rating: true }
      })
    ]);

    // Average seller rating across all products
    const totalReviewCount = sellerReviews.length;
    const avgSellerRating = totalReviewCount > 0
      ? Number((sellerReviews.reduce((sum, r) => sum + r.rating, 0) / totalReviewCount).toFixed(1))
      : 0;

    // Distinct categories for storefront filter
    const categoriesInStore = await prisma.product.findMany({
      where: { sellerId: store.sellerId, status: 'PUBLISHED' },
      select: { category: { select: { id: true, name: true } } },
      distinct: ['categoryId']
    });

    return res.status(200).json({ 
      success: true, 
      data: {
        id: store.id,
        name: store.name,
        description: store.description,
        logoUrl: store.logoUrl,
        bannerUrl: store.bannerUrl,
        status: store.status,
        sellerId: store.sellerId,
        joinedDate: store.createdAt,
        ratingSummary: {
          averageRating: avgSellerRating,
          totalReviews: totalReviewCount
        },
        availableCategories: categoriesInStore.map(c => c.category),
        defaultShippingProfile,
        defaultReturnProfile,
        products: products.map(p => ({
          ...p,
          averageRating: p.reviews.length > 0
            ? Number((p.reviews.reduce((s, r) => s + r.rating, 0) / p.reviews.length).toFixed(1))
            : 0
        })),
        pagination: {
          page: pageNum,
          limit: limitNum,
          total: totalProducts,
          totalPages: Math.ceil(totalProducts / limitNum) || 1
        }
      } 
    });
  } catch (error) {
    console.error('Error fetching public store:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

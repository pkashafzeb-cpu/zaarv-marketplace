import { Request, Response } from 'express';
import { PrismaClient, ProductStatus } from '@prisma/client';
import { logAdminAction } from '../utils/audit.util';
import { isCloudinaryConfigured, uploadBufferToCloudinary } from '../utils/cloudinary';

const prisma = new PrismaClient();

// Seller creates or updates a product
export const upsertProduct = async (req: Request, res: Response) => {
  try {
    const sellerId = req.user!.userId;
    const { 
      id, title, description, sku, dimensions, processingTime, shippingInfo, returnInfo, categoryId,
      originalPriceCents, costPerItemCents,
      condition, conditionDescription, brand, manufacturer, mpn, upc, ean, isbn, gtin,
      attributes, seoTitle, seoDescription, slug, tags,
      hasVariants, variants, allowPersonalization, personalizationInstructions, personalizationRequired,
      shippingProfileId, returnProfileId,
      sourceType, isFinishedGood, productionYear, countryOfOrigin, productionPartner,
      safetyWarnings, certifications, complianceNotes,
      shopSection, isFeatured, autoRenew, allowOffers, minimumOfferCents, internalSellerNotes,
      mediaMetadata, existingImages, existingVideos, status
    } = req.body;
    
    const priceCents = parseInt(req.body.priceCents || 0);
    const stock = parseInt(req.body.stock || 0);
    const weight = req.body.weight ? parseFloat(req.body.weight) : null;

    const files = req.files as Express.Multer.File[];
    let uploadedImages: string[] = [];
    let uploadedVideos: string[] = [];

    if (files && files.length > 0) {
      if (isCloudinaryConfigured()) {
        for (const file of files) {
          const isVideo = file.mimetype.startsWith('video/');
          const fileUrl = await uploadBufferToCloudinary(
            file.buffer,
            'zaarve/products',
            isVideo ? 'video' : 'image'
          );
          if (isVideo) {
            uploadedVideos.push(fileUrl);
          } else {
            uploadedImages.push(fileUrl);
          }
        }
      } else {
        files.forEach(file => {
          const fileUrl = `/uploads/products/${file.filename}`;
          if (file.mimetype.startsWith('video/')) {
            uploadedVideos.push(fileUrl);
          } else {
            uploadedImages.push(fileUrl);
          }
        });
      }
    }

    // Combine existing and newly uploaded media
    let parsedExistingImages: string[] = [];
    if (existingImages) {
      try {
        parsedExistingImages = typeof existingImages === 'string' ? JSON.parse(existingImages) : existingImages;
      } catch (e) {
        parsedExistingImages = Array.isArray(existingImages) ? existingImages : [existingImages];
      }
    }
    const finalImages = [...parsedExistingImages, ...uploadedImages];

    let parsedExistingVideos: string[] = [];
    if (existingVideos) {
      try {
        parsedExistingVideos = typeof existingVideos === 'string' ? JSON.parse(existingVideos) : existingVideos;
      } catch (e) {
        parsedExistingVideos = Array.isArray(existingVideos) ? existingVideos : [existingVideos];
      }
    }
    const finalVideos = [...parsedExistingVideos, ...uploadedVideos];

    // Parse JSON structures
    let parsedAttributes = null;
    if (attributes) {
      try {
        parsedAttributes = typeof attributes === 'string' ? JSON.parse(attributes) : attributes;
      } catch (e) {}
    }

    let parsedMediaMetadata = null;
    if (mediaMetadata) {
      try {
        parsedMediaMetadata = typeof mediaMetadata === 'string' ? JSON.parse(mediaMetadata) : mediaMetadata;
      } catch (e) {}
    }

    let parsedTags: string[] = [];
    if (tags) {
      try {
        parsedTags = typeof tags === 'string' ? JSON.parse(tags) : (Array.isArray(tags) ? tags : [tags]);
      } catch (e) {}
    }

    let parsedVariants: any[] = [];
    if (variants) {
      try {
        parsedVariants = typeof variants === 'string' ? JSON.parse(variants) : variants;
      } catch (e) {}
    }

    // 1. Verify seller is fully approved and active
    const kyc = await prisma.kYCVerification.findUnique({ where: { sellerId } });
    if (!kyc || kyc.status !== 'APPROVED') {
      return res.status(403).json({ success: false, error: 'KYC must be approved to create or edit products' });
    }

    const productData: any = {
      title,
      description,
      priceCents,
      originalPriceCents: originalPriceCents ? parseInt(originalPriceCents) : null,
      costPerItemCents: costPerItemCents ? parseInt(costPerItemCents) : null,
      sku: sku || null,
      stock,
      weight,
      dimensions: dimensions || null,
      processingTime: processingTime || null,
      shippingInfo: shippingInfo || null,
      returnInfo: returnInfo || null,
      categoryId,
      images: finalImages,
      videos: finalVideos,
      mediaMetadata: parsedMediaMetadata,
      condition: condition || 'NEW',
      conditionDescription: conditionDescription || null,
      brand: brand || null,
      manufacturer: manufacturer || null,
      mpn: mpn || null,
      upc: upc || null,
      ean: ean || null,
      isbn: isbn || null,
      gtin: gtin || null,
      attributes: parsedAttributes,
      seoTitle: seoTitle || null,
      seoDescription: seoDescription || null,
      slug: slug || null,
      tags: parsedTags,
      hasVariants: Boolean(hasVariants === true || hasVariants === 'true'),
      allowPersonalization: Boolean(allowPersonalization === true || allowPersonalization === 'true'),
      personalizationInstructions: personalizationInstructions || null,
      personalizationRequired: Boolean(personalizationRequired === true || personalizationRequired === 'true'),
      shippingProfileId: shippingProfileId || null,
      returnProfileId: returnProfileId || null,
      sourceType: sourceType || null,
      isFinishedGood: isFinishedGood !== undefined ? Boolean(isFinishedGood === true || isFinishedGood === 'true') : true,
      productionYear: productionYear ? parseInt(productionYear) : null,
      countryOfOrigin: countryOfOrigin || 'PK',
      productionPartner: productionPartner || null,
      safetyWarnings: safetyWarnings || null,
      certifications: certifications || null,
      complianceNotes: complianceNotes || null,
      shopSection: shopSection || null,
      isFeatured: Boolean(isFeatured === true || isFeatured === 'true'),
      autoRenew: autoRenew !== undefined ? Boolean(autoRenew === true || autoRenew === 'true') : true,
      allowOffers: Boolean(allowOffers === true || allowOffers === 'true'),
      minimumOfferCents: minimumOfferCents ? parseInt(minimumOfferCents) : null,
      internalSellerNotes: internalSellerNotes || null
    };

    if (status) {
      productData.status = status;
    }

    if (id) {
      // Update existing product
      const existing = await prisma.product.findUnique({ where: { id } });
      if (!existing || existing.sellerId !== sellerId) {
        return res.status(403).json({ success: false, error: 'Unauthorized to edit this product' });
      }

      // If published product is edited without explicit status override, set to PENDING_REVIEW or retain status
      if (!status && existing.status === 'PUBLISHED') {
        productData.status = 'PENDING_REVIEW';
      }

      const product = await prisma.product.update({
        where: { id },
        data: productData
      });

      // Synchronize product variations if provided
      if (parsedVariants && parsedVariants.length > 0) {
        // Delete old variants and re-insert
        await prisma.productVariant.deleteMany({ where: { productId: id } });
        for (const v of parsedVariants) {
          await prisma.productVariant.create({
            data: {
              productId: id,
              sku: v.sku || null,
              priceCents: parseInt(v.priceCents || priceCents),
              stock: parseInt(v.stock || 0),
              options: v.options || {},
              imageUrl: v.imageUrl || null,
              isActive: v.isActive !== undefined ? Boolean(v.isActive) : true
            }
          });
        }
      }

      return res.status(200).json({ success: true, data: product });
    } else {
      // Create new product
      productData.sellerId = sellerId;
      if (!productData.status) {
        productData.status = 'DRAFT';
      }

      const product = await prisma.product.create({
        data: productData
      });

      // Synchronize variations
      if (parsedVariants && parsedVariants.length > 0) {
        for (const v of parsedVariants) {
          await prisma.productVariant.create({
            data: {
              productId: product.id,
              sku: v.sku || null,
              priceCents: parseInt(v.priceCents || priceCents),
              stock: parseInt(v.stock || 0),
              options: v.options || {},
              imageUrl: v.imageUrl || null,
              isActive: v.isActive !== undefined ? Boolean(v.isActive) : true
            }
          });
        }
      }

      return res.status(201).json({ success: true, data: product });
    }
  } catch (error) {
    console.error('Error upserting product:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Seller views their own products
export const getSellerProducts = async (req: Request, res: Response) => {
  try {
    const sellerId = req.user!.userId;
    const products = await prisma.product.findMany({ where: { sellerId } });
    return res.status(200).json({ success: true, data: products });
  } catch (error) {
    console.error('Error fetching seller products:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Seller views a specific product
export const getSellerProduct = async (req: Request, res: Response) => {
  try {
    const sellerId = req.user!.userId;
    const { id } = req.params;
    const product = await prisma.product.findUnique({ 
      where: { id },
      include: {
        category: true,
        variants: true,
        shippingProfile: true,
        returnProfile: true
      }
    });
    if (!product || product.sellerId !== sellerId) {
      return res.status(404).json({ success: false, error: 'Product not found' });
    }
    return res.status(200).json({ success: true, data: product });
  } catch (error) {
    console.error('Error fetching seller product:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Admin views pending products
export const getPendingProducts = async (req: Request, res: Response) => {
  try {
    const { status } = req.query; // optional filter: PENDING_REVIEW, PUBLISHED, DRAFT, etc.
    const whereClause = status ? { status: status as any } : { status: 'PENDING_REVIEW' as any };

    const products = await prisma.product.findMany({
      where: whereClause,
      include: { 
        seller: { select: { email: true, store: { select: { name: true } } } },
        category: { select: { id: true, name: true } },
        variants: { select: { id: true, sku: true, priceCents: true, stock: true } }
      },
      orderBy: { createdAt: 'desc' }
    });
    return res.status(200).json({ success: true, data: products });
  } catch (error) {
    console.error('Error fetching pending products:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Seller toggles product status (PUBLISHED <-> DRAFT)
export const toggleSellerProductStatus = async (req: Request, res: Response) => {
  try {
    const sellerId = req.user!.userId;
    const { id } = req.params;
    const { status } = req.body; // 'PUBLISHED' or 'DRAFT'

    if (!['PUBLISHED', 'DRAFT'].includes(status)) {
      return res.status(400).json({ success: false, error: 'Invalid status. Can only be PUBLISHED or DRAFT' });
    }

    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing || existing.sellerId !== sellerId) {
      return res.status(403).json({ success: false, error: 'Unauthorized to update this product' });
    }

    // Verify KYC approved before publishing
    if (status === 'PUBLISHED') {
      const kyc = await prisma.kYCVerification.findUnique({ where: { sellerId } });
      if (!kyc || kyc.status !== 'APPROVED') {
        return res.status(403).json({ success: false, error: 'You must have an approved KYC verification to publish products' });
      }
    }

    const product = await prisma.product.update({
      where: { id },
      data: { status }
    });

    return res.status(200).json({ success: true, data: product });
  } catch (error) {
    console.error('Error toggling product status:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Admin updates product status
export const updateProductStatus = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { status, adminModerationNotes } = req.body; // e.g., 'PUBLISHED', 'REJECTED'

    const validStatuses = Object.values(ProductStatus);
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ success: false, error: 'Invalid product status' });
    }

    const updateData: any = { status };
    if (adminModerationNotes !== undefined) {
      updateData.adminModerationNotes = adminModerationNotes;
    }

    const product = await prisma.product.update({
      where: { id },
      data: updateData
    });

    await logAdminAction(req.user!.userId, `UPDATE_PRODUCT_${status}`, product.id);

    return res.status(200).json({ success: true, data: product });
  } catch (error) {
    console.error('Error updating product status:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Seller or Admin deletes / archives a product
export const deleteProduct = async (req: Request, res: Response) => {
  try {
    const userId = req.user!.userId;
    const userRole = req.user!.role;
    const id = req.params.id as string;

    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Product not found' });
    }

    if (userRole !== 'ADMIN' && existing.sellerId !== userId) {
      return res.status(403).json({ success: false, error: 'Unauthorized to delete this product' });
    }

    // If product has been ordered, soft-archive it to preserve ledger and audit history
    const orderCount = await prisma.orderItem.count({ where: { productId: id } });
    if (orderCount > 0) {
      await prisma.product.update({
        where: { id },
        data: { status: 'ARCHIVED' }
      });
      return res.status(200).json({ success: true, message: 'Product archived successfully' });
    }

    // No order history — clean up dependents and hard-delete
    await prisma.$transaction([
      prisma.cartItem.deleteMany({ where: { productId: id } }),
      prisma.wishlistItem.deleteMany({ where: { productId: id } }),
      prisma.productVariant.deleteMany({ where: { productId: id } }),
      prisma.review.deleteMany({ where: { productId: id } }),
      prisma.product.delete({ where: { id } })
    ]);

    return res.status(200).json({ success: true, message: 'Product deleted successfully' });
  } catch (error) {
    console.error('Error deleting product:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

import type { Request, Response } from 'express';
import type { AuthenticatedRequest } from '@/shared/types/index.js';
import { ApiError } from '@/shared/errors/api-error.js';
import { ApiResponse } from '@/shared/utils/api-response.js';
import { AdminService } from './admin.service.js';
import { CatalogService } from '@/modules/catalog/catalog.service.js';

export class ContentController {
  static products = async (_req: Request, res: Response) =>
    res.json(ApiResponse.success('Published products retrieved', await CatalogService.getPublishedProducts()));
  static product = async (req: Request, res: Response) => {
    const product = await CatalogService.requirePublishedProductBySlug(String(req.params.productSlug));
    res.json(ApiResponse.success('Product retrieved', product));
  };
  static reviews = async (req: Request, res: Response) => res.json(ApiResponse.success('Product reviews retrieved', await AdminService.productReviews(String(req.params.productSlug))));
  static lead = async (req: Request, res: Response) => res.status(201).json(ApiResponse.success('Request submitted successfully', await AdminService.createLead(req.body)));
  static review = async (req: AuthenticatedRequest, res: Response) => res.status(201).json(ApiResponse.success('Review submitted for approval', await AdminService.createReview(String(req.params.productSlug), req.user!.userId, req.body)));
  static wishlist = async (req: AuthenticatedRequest, res: Response) => res.json(ApiResponse.success('Wishlist retrieved', await AdminService.wishlist(req.user!.userId)));
  static addWishlist = async (req: AuthenticatedRequest, res: Response) => res.status(201).json(ApiResponse.success('Product added to wishlist', await AdminService.addWishlist(req.user!.userId, String(req.params.productSlug))));
  static removeWishlist = async (req: AuthenticatedRequest, res: Response) => { await AdminService.removeWishlist(req.user!.userId, String(req.params.productSlug)); res.json(ApiResponse.success('Product removed from wishlist')); };

  static collections = async (_req: Request, res: Response) =>
    res.json(ApiResponse.success('Collections retrieved', await AdminService.listPublishedCollections()));

  static collection = async (req: Request, res: Response) => {
    const collection = await AdminService.getPublishedCollectionBySlug(String(req.params.slug));
    if (!collection) throw ApiError.notFound('Collection not found');
    res.json(ApiResponse.success('Collection retrieved', collection));
  };

  static offers = async (_req: Request, res: Response) =>
    res.json(ApiResponse.success('Offers retrieved', await AdminService.listPublishedOffers()));

  static categories = async (_req: Request, res: Response) =>
    res.json(ApiResponse.success('Categories retrieved', await AdminService.listPublishedCategories()));

  static siteSettings = async (_req: Request, res: Response) =>
    res.json(ApiResponse.success('Site settings retrieved', await AdminService.getSiteSettings()));
}

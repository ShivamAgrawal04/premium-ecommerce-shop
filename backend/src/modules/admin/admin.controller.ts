import type { AuthenticatedRequest } from '@/shared/types/index.js';
import type { Request, Response } from 'express';
import { ApiResponse } from '@/shared/utils/api-response.js';
import { AdminService } from './admin.service.js';
import { StaffService } from './staff.service.js';

const ok = (res: Response, message: string, data?: unknown) =>
  res.status(200).json(ApiResponse.success(message, data));

export class AdminController {
  static products = async (_req: AuthenticatedRequest, res: Response) =>
    ok(res, 'Products retrieved', await AdminService.listProducts());
  static createProduct = async (req: Request, res: Response) =>
    res
      .status(201)
      .json(ApiResponse.success('Product created', await AdminService.createProduct(req.body)));
  static updateProduct = async (req: Request, res: Response) =>
    ok(res, 'Product updated', await AdminService.updateProduct(String(req.params.id), req.body));
  static deleteProduct = async (req: Request, res: Response) => {
    await AdminService.deleteProduct(String(req.params.id));
    ok(res, 'Product deleted');
  };

  static leads = async (_req: AuthenticatedRequest, res: Response) =>
    ok(res, 'Leads retrieved', await AdminService.listLeads());
  static updateLead = async (req: Request, res: Response) =>
    ok(res, 'Lead updated', await AdminService.updateLead(String(req.params.id), req.body.status));
  static deleteLead = async (req: Request, res: Response) => {
    await AdminService.deleteLead(String(req.params.id));
    ok(res, 'Lead deleted');
  };

  static reviews = async (_req: AuthenticatedRequest, res: Response) =>
    ok(res, 'Reviews retrieved', await AdminService.listReviews());
  static moderateReview = async (req: Request, res: Response) =>
    ok(
      res,
      'Review moderation updated',
      await AdminService.moderateReview(String(req.params.id), req.body.approved),
    );

  static collections = async (_req: AuthenticatedRequest, res: Response) =>
    ok(res, 'Collections retrieved', await AdminService.listCollections());
  static createCollection = async (req: Request, res: Response) =>
    res
      .status(201)
      .json(
        ApiResponse.success('Collection created', await AdminService.createCollection(req.body)),
      );
  static updateCollection = async (req: Request, res: Response) =>
    ok(
      res,
      'Collection updated',
      await AdminService.updateCollection(String(req.params.id), req.body),
    );
  static deleteCollection = async (req: Request, res: Response) => {
    await AdminService.deleteCollection(String(req.params.id));
    ok(res, 'Collection deleted');
  };

  static offers = async (_req: AuthenticatedRequest, res: Response) =>
    ok(res, 'Offers retrieved', await AdminService.listOffers());
  static createOffer = async (req: Request, res: Response) =>
    res
      .status(201)
      .json(ApiResponse.success('Offer created', await AdminService.createOffer(req.body)));
  static updateOffer = async (req: Request, res: Response) =>
    ok(res, 'Offer updated', await AdminService.updateOffer(String(req.params.id), req.body));
  static deleteOffer = async (req: Request, res: Response) => {
    await AdminService.deleteOffer(String(req.params.id));
    ok(res, 'Offer deleted');
  };

  static categories = async (_req: AuthenticatedRequest, res: Response) =>
    ok(res, 'Categories retrieved', await AdminService.listCategories());
  static createCategory = async (req: Request, res: Response) =>
    res
      .status(201)
      .json(ApiResponse.success('Category created', await AdminService.createCategory(req.body)));
  static updateCategory = async (req: Request, res: Response) =>
    ok(res, 'Category updated', await AdminService.updateCategory(String(req.params.id), req.body));
  static deleteCategory = async (req: Request, res: Response) => {
    await AdminService.deleteCategory(String(req.params.id));
    ok(res, 'Category deleted');
  };

  static siteSettings = async (_req: AuthenticatedRequest, res: Response) =>
    ok(res, 'Site settings retrieved', await AdminService.getSiteSettings());
  static updateSiteSettings = async (req: Request, res: Response) =>
    ok(res, 'Site settings updated', await AdminService.updateSiteSettings(req.body));

  static users = async (_req: AuthenticatedRequest, res: Response) =>
    ok(res, 'Users retrieved', await StaffService.listUsers());
  static createUser = async (req: Request, res: Response) =>
    res
      .status(201)
      .json(ApiResponse.success('User created', await StaffService.createStaffUser(req.body)));
  static updateUser = async (req: Request, res: Response) =>
    ok(res, 'User updated', await StaffService.updateUser(String(req.params.id), req.body));

  static bills = async (_req: AuthenticatedRequest, res: Response) =>
    ok(res, 'Bills retrieved', await StaffService.listBills());
  static createBill = async (req: AuthenticatedRequest, res: Response) =>
    res.status(201).json(
      ApiResponse.success(
        'Bill created',
        await StaffService.createBill(String(req.user?.userId), req.body),
      ),
    );
  static sendBill = async (req: Request, res: Response) =>
    ok(res, 'Bill ready to send', await StaffService.sendBill(String(req.params.id)));
  static deleteBill = async (req: Request, res: Response) => {
    await StaffService.deleteBill(String(req.params.id));
    ok(res, 'Bill deleted');
  };
}

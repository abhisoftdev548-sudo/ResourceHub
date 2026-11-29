import {
  Resource,
  type ResourceDoc,
  RESOURCE_TYPES,
  type ResourceType,
  type ResourceDeliveryType,
} from "../models/Resource.js";
import { Category } from "../models/Category.js";
import { ApiError } from "../utils/apiError.js";
import { toDriveDownloadUrl } from "../utils/driveLink.js";
import type { Types } from "mongoose";

export interface ResourceListQuery {
  search?: string;
  category?: string; // category slug
  type?: ResourceType;
  sort?: "newest" | "oldest" | "title-asc" | "title-desc";
  page?: number;
  limit?: number;
}

export interface Paginated<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ResourceWithCategory extends ResourceDoc {
  category?: { _id: string; name: string; slug: string; icon: string } | null;
}

const SORTS: Record<string, Record<string, 1 | -1>> = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  "title-asc": { title: 1 },
  "title-desc": { title: -1 },
};

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildFilter(query: ResourceListQuery, categoryId?: Types.ObjectId) {
  const filter: Record<string, unknown> = {};
  const and: Record<string, unknown>[] = [];

  if (query.search) {
    const rx = new RegExp(escapeRegex(query.search), "i");
    and.push({
      $or: [{ title: rx }, { description: rx }, { resourceType: rx }],
    });
  }
  if (categoryId) filter.categoryId = categoryId;
  if (query.type) filter.resourceType = query.type;

  if (and.length > 0) filter.$and = and;
  return filter;
}

async function attachCategories(docs: ResourceDoc[]): Promise<ResourceWithCategory[]> {
  const categoryIds = [...new Set(docs.map((d) => String(d.categoryId)))];
  const categories = await Category.find({ _id: { $in: categoryIds } })
    .select("name slug icon")
    .lean<{ _id: Types.ObjectId; name: string; slug: string; icon: string }[]>();
  const map = new Map(categories.map((c) => [String(c._id), c]));
  return docs.map((d) => {
    const cat = map.get(String(d.categoryId)) ?? null;
    return {
      ...(d as unknown as ResourceDoc),
      category: cat ? { _id: String(cat._id), name: cat.name, slug: cat.slug, icon: cat.icon } : null,
    };
  });
}

function hideSpecialUrls(resources: ResourceWithCategory[], canSeeSpecial: boolean): ResourceWithCategory[] {
  if (canSeeSpecial) return resources;
  return resources.map((resource) =>
    resource.isSpecial ? { ...resource, url: "" } : resource,
  );
}

export const resourceService = {
  async list(query: ResourceListQuery, canSeeSpecial = false): Promise<Paginated<ResourceWithCategory>> {
    let categoryId: Types.ObjectId | undefined;
    if (query.category) {
      const category = await Category.findOne({ slug: query.category }).lean<{ _id: Types.ObjectId } | null>();
      if (!category) throw ApiError.notFound("Category not found");
      categoryId = category._id;
    }

    const filter = buildFilter(query, categoryId);
    const sort = SORTS[query.sort ?? "newest"] ?? SORTS.newest;
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    const [docs, total] = await Promise.all([
      Resource.find(filter)
        .sort(sort)
        .skip((page - 1) * limit)
        .limit(limit)
        .lean<ResourceDoc[]>(),
      Resource.countDocuments(filter),
    ]);

    return {
      items: hideSpecialUrls(await attachCategories(docs), canSeeSpecial),
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  },

  async listByCategorySlug(
    slug: string,
    query: ResourceListQuery,
    canSeeSpecial = false,
  ): Promise<Paginated<ResourceWithCategory>> {
    return this.list({ ...query, category: slug }, canSeeSpecial);
  },

  async getById(id: string, canSeeSpecial = false): Promise<ResourceWithCategory> {
    const doc = await Resource.findById(id).lean<ResourceDoc | null>();
    if (!doc) throw ApiError.notFound("Resource not found");
    if (doc.isSpecial && !canSeeSpecial) throw ApiError.forbidden("Log in to access this special resource");
    const [withCategory] = await attachCategories([doc]);
    return withCategory;
  },

  async create(
    input: {
      title: string;
      description?: string;
      url: string;
      resourceType?: string;
      deliveryType?: ResourceDeliveryType;
      isSpecial?: boolean;
      categoryId: string;
    },
    createdBy: string,
  ): Promise<ResourceWithCategory> {
    await assertCategoryExists(input.categoryId);
    const deliveryType = input.deliveryType ?? "drive";
    const url = deliveryType === "drive" ? toDriveDownloadUrl(input.url) : input.url;
    if (!url) throw ApiError.badRequest("Please provide a valid Google Drive file link");
    const doc = await Resource.create({
      title: input.title,
      description: input.description ?? "",
      url,
      resourceType: input.resourceType ?? "link",
      deliveryType,
      isSpecial: input.isSpecial ?? false,
      categoryId: input.categoryId,
      createdBy,
    });
    const [withCategory] = await attachCategories([doc.toObject() as ResourceDoc]);
    return withCategory;
  },

  async update(
    id: string,
    input: {
      title?: string;
      description?: string;
      url?: string;
      resourceType?: string;
      deliveryType?: ResourceDeliveryType;
      isSpecial?: boolean;
      categoryId?: string;
    },
  ): Promise<ResourceWithCategory> {
    if (input.categoryId) await assertCategoryExists(input.categoryId);
    const existing = await Resource.findById(id).lean<ResourceDoc | null>();
    if (!existing) throw ApiError.notFound("Resource not found");
    const effectiveDeliveryType = input.deliveryType ?? existing.deliveryType ?? "drive";
    const updates = { ...input };
    if (input.url) {
      const url = effectiveDeliveryType === "drive" ? toDriveDownloadUrl(input.url) : input.url;
      if (!url) throw ApiError.badRequest("Please provide a valid Google Drive file link");
      updates.url = url;
    }
    const doc = await Resource.findByIdAndUpdate(id, { $set: updates }, { new: true, runValidators: true }).lean<ResourceDoc | null>();
    if (!doc) throw ApiError.notFound("Resource not found");
    const [withCategory] = await attachCategories([doc]);
    return withCategory;
  },

  async remove(id: string): Promise<void> {
    const doc = await Resource.findByIdAndDelete(id);
    if (!doc) throw ApiError.notFound("Resource not found");
  },

  async recent(limit = 6, canSeeSpecial = false): Promise<ResourceWithCategory[]> {
    const docs = await Resource.find({})
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean<ResourceDoc[]>();
    return hideSpecialUrls(await attachCategories(docs), canSeeSpecial);
  },
};

async function assertCategoryExists(categoryId: string) {
  const exists = await Category.exists({ _id: categoryId });
  if (!exists) throw ApiError.badRequest("The selected category does not exist");
}

export { RESOURCE_TYPES };

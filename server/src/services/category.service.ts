import { Category, type CategoryDoc } from "../models/Category.js";
import { Resource } from "../models/Resource.js";
import { ApiError } from "../utils/apiError.js";
import { slugify, uniqueSlug } from "../utils/slugify.js";

export interface CategoryWithCount extends CategoryDoc {
  resourceCount: number;
  hasSpecialResources: boolean;
}

async function withResourceCounts(categories: CategoryDoc[]): Promise<CategoryWithCount[]> {
  if (categories.length === 0) return [];
  const counts = await Resource.aggregate<{ _id: unknown; count: number; specialCount: number }>([
    { $match: { categoryId: { $in: categories.map((c) => c._id) } } },
    {
      $group: {
        _id: "$categoryId",
        count: { $sum: 1 },
        specialCount: { $sum: { $cond: [{ $eq: ["$isSpecial", true] }, 1, 0] } },
      },
    },
  ]);
  const map = new Map(counts.map((c) => [String(c._id), c]));
  return categories.map((c) => ({
    ...c,
    resourceCount: map.get(String(c._id))?.count ?? 0,
    hasSpecialResources: (map.get(String(c._id))?.specialCount ?? 0) > 0,
  }));
}

export const categoryService = {
  async listAll(): Promise<CategoryWithCount[]> {
    const categories = await Category.find().sort({ name: 1 }).lean<CategoryDoc[]>();
    return withResourceCounts(categories);
  },

  async getBySlug(slug: string): Promise<CategoryWithCount> {
    const category = await Category.findOne({ slug }).lean<CategoryDoc | null>();
    if (!category) throw ApiError.notFound("Category not found");
    const [withCount] = await withResourceCounts([category]);
    return withCount;
  },

  async getById(id: string): Promise<CategoryDoc> {
    const category = await Category.findById(id).lean<CategoryDoc | null>();
    if (!category) throw ApiError.notFound("Category not found");
    return category;
  },

  async create(input: { name: string; description?: string; icon?: string }): Promise<CategoryDoc> {
    const base = slugify(input.name);
    const existing = await Category.find().select("slug").lean<{ slug: string }[]>();
    const taken = new Set(existing.map((c) => c.slug));
    const slug = uniqueSlug(base, (s) => taken.has(s));
    const category = await Category.create({
      name: input.name,
      slug,
      description: input.description ?? "",
      icon: input.icon ?? "folder",
    });
    return category.toObject() as CategoryDoc;
  },

  async update(id: string, input: { name?: string; description?: string; icon?: string }): Promise<CategoryDoc> {
    const category = await Category.findById(id);
    if (!category) throw ApiError.notFound("Category not found");
    if (input.name !== undefined) {
      category.name = input.name;
      // Keep slug stable on rename — URLs that students already share must not break.
    }
    if (input.description !== undefined) category.description = input.description;
    if (input.icon !== undefined) category.icon = input.icon;
    await category.save();
    return category.toObject() as CategoryDoc;
  },

  async remove(id: string): Promise<void> {
    const category = await Category.findById(id);
    if (!category) throw ApiError.notFound("Category not found");
    const resourceCount = await Resource.countDocuments({ categoryId: category._id });
    if (resourceCount > 0) {
      throw ApiError.conflict(
        `This category still contains ${resourceCount} resource${resourceCount === 1 ? "" : "s"}. Move or delete them first.`,
      );
    }
    await category.deleteOne();
  },
};

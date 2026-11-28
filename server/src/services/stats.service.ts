import { Resource } from "../models/Resource.js";
import { Category } from "../models/Category.js";
import { User } from "../models/User.js";
import { resourceService } from "./resource.service.js";
import { resourceClickService } from "./resource-click.service.js";

export const statsService = {
  /** Public/student-facing overview numbers. */
  async overview() {
    const [totalCategories, totalResources, recent] = await Promise.all([
      Category.countDocuments(),
      Resource.countDocuments({ isSpecial: { $ne: true } }),
      resourceService.recent(6),
    ]);
    return { totalCategories, totalResources, recent };
  },

  /** Admin dashboard numbers. */
  async adminStats() {
    const [totalCategories, totalResources, totalStudents, recent, byCategory, clicks] = await Promise.all([
      Category.countDocuments(),
      Resource.countDocuments(),
      User.countDocuments({ role: "student" }),
      resourceService.recent(5, true),
      Resource.aggregate<{ _id: unknown; count: number }>([
        { $group: { _id: "$categoryId", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 6 },
      ]),
      resourceClickService.adminSummary(),
    ]);

    const categoryIds = byCategory.map((c) => c._id);
    const categories = await Category.find({ _id: { $in: categoryIds } })
      .select("name slug icon")
      .lean<{ _id: unknown; name: string; slug: string; icon: string }[]>();
    const map = new Map(categories.map((c) => [String(c._id), c]));

    return {
      totalCategories,
      totalResources,
      totalStudents,
      totalClicks: clicks.totalClicks,
      recentClicks: clicks.recentClicks,
      recent,
      byCategory: byCategory.map((c) => ({
        category: map.get(String(c._id)) ?? null,
        count: c.count,
      })),
    };
  },
};

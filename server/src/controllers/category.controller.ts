import type { Request, Response } from "express";
import { categoryService } from "../services/category.service.js";

export const categoryController = {
  async list(_req: Request, res: Response) {
    const categories = await categoryService.listAll();
    res.json({ success: true, data: { categories } });
  },

  async getBySlug(req: Request, res: Response) {
    const category = await categoryService.getBySlug(req.params.slug);
    res.json({ success: true, data: { category } });
  },

  async create(req: Request, res: Response) {
    const category = await categoryService.create(req.body);
    res.status(201).json({ success: true, message: "Category created", data: { category } });
  },

  async update(req: Request, res: Response) {
    const category = await categoryService.update(req.params.id, req.body);
    res.json({ success: true, message: "Category updated", data: { category } });
  },

  async remove(req: Request, res: Response) {
    await categoryService.remove(req.params.id);
    res.json({ success: true, message: "Category deleted" });
  },
};

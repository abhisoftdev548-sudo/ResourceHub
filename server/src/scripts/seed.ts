/**
 * Seeds the database with starter academic categories and resources so the
 * hub is useful on first launch. Everything created here is ordinary database
 * data that administrators can edit or delete — nothing is hardcoded in the UI.
 *
 * Usage: npm run seed
 */
import { connectDatabase, disconnectDatabase } from "../config/db.js";
import { User } from "../models/User.js";
import { Category } from "../models/Category.js";
import { Resource } from "../models/Resource.js";
import { ensureAdminAccount } from "./ensureAdmin.js";
import { logger } from "../utils/logger.js";
import type { Types } from "mongoose";

const CATEGORY_SEED = [
  {
    name: "Lecture Notes",
    slug: "lecture-notes",
    description: "Chapter-wise handwritten and typed notes from daily lectures.",
    icon: "notebook-pen",
  },
  {
    name: "Previous Year Questions",
    slug: "previous-year-questions",
    description: "Question papers from previous university and mid-term examinations.",
    icon: "file-question",
  },
  {
    name: "Syllabus & Curriculum",
    slug: "syllabus",
    description: "Official syllabus copies, course outlines and academic calendars.",
    icon: "scroll-text",
  },
  {
    name: "Assignments",
    slug: "assignments",
    description: "Assignment briefs, reference material and submission guidelines.",
    icon: "clipboard-list",
  },
  {
    name: "Practical Files",
    slug: "practical-files",
    description: "Lab manuals, programs, viva questions and practical write-ups.",
    icon: "flask-conical",
  },
  {
    name: "Reference Books",
    slug: "reference-books",
    description: "Recommended textbooks, PDFs and trusted reading material.",
    icon: "book-open",
  },
  {
    name: "Video Lectures",
    slug: "video-lectures",
    description: "Recorded lectures and curated explainer videos from top educators.",
    icon: "play-circle",
  },
  {
    name: "Exam Preparation",
    slug: "exam-preparation",
    description: "Formula sheets, quick-revision guides and important question sets.",
    icon: "graduation-cap",
  },
];

const RESOURCE_SEED: Array<{
  title: string;
  description: string;
  url: string;
  resourceType: string;
  categorySlug: string;
}> = [
  {
    title: "Data Structures — Complete Notes Collection",
    description: "Well-organized notes covering arrays, linked lists, trees, graphs and hashing with solved examples.",
    url: "https://www.geeksforgeeks.org/data-structures/",
    resourceType: "notes",
    categorySlug: "lecture-notes",
  },
  {
    title: "DBMS Normalization Quick Notes",
    description: "Concise explanation of 1NF to BCNF with practical normalization examples.",
    url: "https://www.geeksforgeeks.org/introduction-of-database-normalization/",
    resourceType: "notes",
    categorySlug: "lecture-notes",
  },
  {
    title: "Operating Systems — Gate Smashers Playlist",
    description: "Complete OS lecture series covering processes, scheduling, deadlocks and memory management.",
    url: "https://www.youtube.com/results?search_query=operating+system+full+course",
    resourceType: "video",
    categorySlug: "video-lectures",
  },
  {
    title: "University Exam Question Paper Archive",
    description: "Collection of previous year question papers for undergraduate engineering courses.",
    url: "https://www.javatpoint.com/",
    resourceType: "question-paper",
    categorySlug: "previous-year-questions",
  },
  {
    title: "Computer Networks Syllabus Overview",
    description: "Standard syllabus structure for computer networks with unit-wise topic breakdown.",
    url: "https://en.wikipedia.org/wiki/Computer_network",
    resourceType: "syllabus",
    categorySlug: "syllabus",
  },
  {
    title: "GeeksforGeeks Practice Portal",
    description: "Practice coding problems by topic and difficulty — great for assignment preparation.",
    url: "https://practice.geeksforgeeks.org/",
    resourceType: "tool",
    categorySlug: "assignments",
  },
  {
    title: "Python Practical Programs Reference",
    description: "Solved python programs for lab practicals with explanations.",
    url: "https://www.w3schools.com/python/",
    resourceType: "practical",
    categorySlug: "practical-files",
  },
  {
    title: "Introduction to Algorithms (CLRS) Resources",
    description: "Official page with supplementary material for the classic CLRS algorithms textbook.",
    url: "https://mitpress.mit.edu/9780262046305/introduction-to-algorithms/",
    resourceType: "reference",
    categorySlug: "reference-books",
  },
  {
    title: "Last-Minute Revision — Important Questions",
    description: "Curated important questions and formula sheet for quick exam revision.",
    url: "https://www.sanfoundry.com/",
    resourceType: "notes",
    categorySlug: "exam-preparation",
  },
];

async function seed() {
  await connectDatabase();
  await ensureAdminAccount();

  const admin = await User.findOne({ role: "admin" });
  if (!admin) throw new Error("Admin account missing");

  const createdCategories = new Map<string, Types.ObjectId>();
  for (const cat of CATEGORY_SEED) {
    const existing = await Category.findOne({ slug: cat.slug });
    if (existing) {
      createdCategories.set(cat.slug, existing._id as Types.ObjectId);
      continue;
    }
    const created = await Category.create(cat);
    createdCategories.set(cat.slug, created._id as Types.ObjectId);
    logger.info(`Seeded category: ${cat.name}`);
  }

  for (const res of RESOURCE_SEED) {
    const categoryId = createdCategories.get(res.categorySlug);
    if (!categoryId) continue;
    const exists = await Resource.findOne({ title: res.title, categoryId });
    if (exists) continue;
    await Resource.create({ ...res, categoryId, createdBy: admin._id });
    logger.info(`Seeded resource: ${res.title}`);
  }

  logger.info("Seed complete ✔");
  await disconnectDatabase();
}

seed().catch((err) => {
  logger.error("Seed failed:", err);
  process.exit(1);
});

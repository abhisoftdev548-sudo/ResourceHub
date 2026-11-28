export type UserRole = "student" | "admin";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface Category {
  _id: string;
  name: string;
  slug: string;
  description: string;
  icon: string;
  resourceCount: number;
  createdAt: string;
  updatedAt: string;
}

export type ResourceType =
  | "notes"
  | "question-paper"
  | "syllabus"
  | "assignment"
  | "practical"
  | "reference"
  | "video"
  | "tool"
  | "link"
  | "other";

export interface Resource {
  _id: string;
  title: string;
  description: string;
  url: string;
  resourceType: ResourceType;
  categoryId: string;
  category?: { _id: string; name: string; slug: string; icon: string } | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface Paginated<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  success: true;
  data: Paginated<T>;
}

export interface DashboardOverview {
  totalCategories: number;
  totalResources: number;
  recent: Resource[];
}

export interface AdminStats {
  totalCategories: number;
  totalResources: number;
  totalStudents: number;
  recent: Resource[];
  byCategory: Array<{ category: { _id: string; name: string; slug: string; icon: string } | null; count: number }>;
}

export interface ApiFailure {
  success: false;
  error: { code: string; message: string; details?: Record<string, string[]> };
}

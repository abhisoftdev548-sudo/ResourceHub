import {
  FolderOpen,
  NotebookPen,
  FileQuestion,
  ScrollText,
  ClipboardList,
  FlaskConical,
  BookOpen,
  PlayCircle,
  GraduationCap,
  Link as LinkIcon,
  Wrench,
  FileText,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  folder: FolderOpen,
  "notebook-pen": NotebookPen,
  "file-question": FileQuestion,
  "scroll-text": ScrollText,
  "clipboard-list": ClipboardList,
  "flask-conical": FlaskConical,
  "book-open": BookOpen,
  "play-circle": PlayCircle,
  "graduation-cap": GraduationCap,
  link: LinkIcon,
  tool: Wrench,
  "file-text": FileText,
};

/** Resolves a category icon name (stored in the database) to a Lucide icon. */
export function categoryIcon(name?: string): LucideIcon {
  return ICONS[name ?? ""] ?? FolderOpen;
}

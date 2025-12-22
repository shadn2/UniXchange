import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: string | Date) {
  return new Date(date).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatRelativeTime(date: string | Date) {
  const now = new Date();
  const then = new Date(date);
  const diffMs = now.getTime() - then.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return formatDate(date);
}

export function truncate(str: string, length: number) {
  if (str.length <= length) return str;
  return str.slice(0, length) + "...";
}

export function getInitials(name?: string | null) {
  if (!name) return "?";
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

export function getRiskColor(score: number) {
  if (score >= 70) return "text-red-600 bg-red-100";
  if (score >= 40) return "text-yellow-600 bg-yellow-100";
  return "text-green-600 bg-green-100";
}

export function getStatusColor(status: string) {
  switch (status) {
    case "PENDING":
      return "text-yellow-600 bg-yellow-100";
    case "UNDER_REVIEW":
      return "text-blue-600 bg-blue-100";
    case "RESOLVED":
      return "text-green-600 bg-green-100";
    case "DISMISSED":
      return "text-gray-600 bg-gray-100";
    case "ESCALATED":
      return "text-red-600 bg-red-100";
    default:
      return "text-gray-600 bg-gray-100";
  }
}

export function getRoleColor(role: string) {
  switch (role) {
    case "ADMIN":
      return "text-purple-600 bg-purple-100";
    case "MODERATOR":
      return "text-blue-600 bg-blue-100";
    case "STUDENT":
      return "text-gray-600 bg-gray-100";
    default:
      return "text-gray-600 bg-gray-100";
  }
}

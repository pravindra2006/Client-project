import type { UserRole } from "@devashish/shared";

export interface SessionUser {
  id?: string;
  name?: string | null;
  email?: string | null;
  role?: UserRole | string | null;
  phone?: string | null;
  companyName?: string | null;
}

export function isAdminRole(role?: string | null): boolean {
  return role === "admin" || role === "super_admin";
}

export function getAuthPaths(isConsultancyShell: boolean): {
  login: string;
  register: string;
  defaultRedirect: string;
} {
  return isConsultancyShell
    ? {
        login: "/consultancy/login",
        register: "/consultancy/register",
        defaultRedirect: "/consultancy/dashboard",
      }
    : {
        login: "/login",
        register: "/register",
        defaultRedirect: "/consultancy/dashboard",
      };
}

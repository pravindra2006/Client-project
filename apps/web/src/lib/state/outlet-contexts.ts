import { useOutletContext } from "react-router-dom";
import type {
  CategoryDto,
  CompanyIdentitySettings,
  ConsultancyConfigSettings,
  NavigationItemDto,
  StudentMeData,
} from "@devashish/shared";

export interface MainShellData {
  configured: boolean;
  identity: CompanyIdentitySettings;
  consultancyConfig?: ConsultancyConfigSettings;
  mainNav: NavigationItemDto[];
  footerNav: NavigationItemDto[];
  consultancyNav?: NavigationItemDto[];
  categories: CategoryDto[];
}

export interface StudentPortalContextValue {
  me: StudentMeData;
  reloadMe: () => Promise<void>;
  consultancyConfig: ConsultancyConfigSettings;
}

export function useMainShellContext(): MainShellData | null {
  return useOutletContext<MainShellData | null>();
}

export function useStudentPortalContext(): StudentPortalContextValue {
  return useOutletContext<StudentPortalContextValue>();
}

export function useConsultancyOutletContext(): {
  consultancyConfig?: ConsultancyConfigSettings;
} | null {
  return useOutletContext<{
    consultancyConfig?: ConsultancyConfigSettings;
  } | null>();
}

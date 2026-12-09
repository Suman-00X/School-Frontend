import { api, segment } from "@/common/api";
import type { Person, RaiserGroup } from "../../shared/api/helpdesk";

/* /helpdesk/categories: what tickets are about, who may raise in each, its handlers (any
   employee) and whether raisers may stay anonymous (SLA disabled, D-89: no hours). The list is
   every category in the school's order, disabled ones included. Helpdesk managers and admins
   create and edit categories (helpdesk.categories.create, .manage); only admins remove one
   (helpdesk.categories.remove). */
export const CATEGORIES_PATH = "/helpdesk/categories";
export const HANDLER_OPTIONS_PATH = `${CATEGORIES_PATH}/handler-options`;

export type HelpdeskCategory = {
  id: string;
  name: string;
  description: string | null;
  raiserGroups: RaiserGroup[];
  allowAnonymous: boolean;
  sortOrder: number;
  isEnabled: boolean;
  handlers: (Person & { isActive?: boolean })[];
};

export type CategoryInput = {
  name: string;
  description?: string;
  raiserGroups: RaiserGroup[];
  allowAnonymous: boolean;
  isEnabled: boolean;
  handlerIds: string[];
};

export const createCategory = (body: CategoryInput) => api.post<HelpdeskCategory>(CATEGORIES_PATH, body);
export const updateCategory = ({ id, ...body }: Partial<CategoryInput> & { id: string }) =>
  api.patch<HelpdeskCategory>(`${CATEGORIES_PATH}/${segment(id)}`, body);
export const removeCategory = (id: string) => api.delete<null>(`${CATEGORIES_PATH}/${segment(id)}`);
export const reorderCategories = (categoryIds: string[]) =>
  api.put<HelpdeskCategory[]>(`${CATEGORIES_PATH}/order`, { categoryIds });

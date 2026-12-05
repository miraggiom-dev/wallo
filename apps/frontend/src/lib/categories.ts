import { supabase } from "./supabase";
import type { Category } from "../types";

interface CategoryRow {
  id: string;
  user_id: string | null;
  name: string;
  type: "income" | "expense";
  icon: string | null;
  is_default: boolean;
}

interface SubcategoryRow {
  id: string;
  category_id: string;
  name: string;
}

async function getCategoryRows(userId: string): Promise<CategoryRow[]> {
  const { data, error } = await supabase
    .from("categories")
    .select("id,user_id,name,type,icon,is_default")
    .or(`user_id.is.null,user_id.eq.${userId}`)
    .order("name");

  if (error) throw error;
  return data ?? [];
}

async function getSubcategoryRows(
  categoryIds: string[],
): Promise<SubcategoryRow[]> {
  if (categoryIds.length === 0) return [];

  const { data, error } = await supabase
    .from("subcategories")
    .select("id,category_id,name")
    .in("category_id", categoryIds)
    .order("name");

  if (error) throw error;
  return data ?? [];
}

function mapCategories(
  rows: CategoryRow[],
  subcategoryRows: SubcategoryRow[],
): Category[] {
  const namesByCategory = new Map<string, string[]>();
  for (const subcategory of subcategoryRows) {
    const names = namesByCategory.get(subcategory.category_id) ?? [];
    names.push(subcategory.name);
    namesByCategory.set(subcategory.category_id, names);
  }

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    type: row.type,
    subcategories: namesByCategory.get(row.id) ?? [],
    isDefault: row.is_default,
    icon: row.icon ?? "",
  }));
}

export async function getCategories(userId: string): Promise<Category[]> {
  const rows = await getCategoryRows(userId);
  const subcategories = await getSubcategoryRows(rows.map((row) => row.id));
  return mapCategories(rows, subcategories);
}

export async function saveCustomCategories(
  userId: string,
  categories: Category[],
): Promise<Category[]> {
  const desired = categories.filter((category) => !category.isDefault);
  const existingRows = (await getCategoryRows(userId)).filter(
    (category) => category.user_id === userId,
  );
  const existingByName = new Map(
    existingRows.map((category) => [category.name, category]),
  );
  const desiredByName = new Map(
    desired.map((category) => [category.name, category]),
  );

  for (const category of existingRows) {
    if (desiredByName.has(category.name)) continue;

    const { error: deleteError } = await supabase
      .from("categories")
      .delete()
      .eq("id", category.id)
      .eq("user_id", userId);
    if (deleteError) throw deleteError;
  }

  const savedCategoryIds = new Map<string, string>();
  for (const category of desired) {
    const existing = existingByName.get(category.name);
    if (existing) {
      const { error } = await supabase
        .from("categories")
        .update({
          type: category.type ?? "expense",
          icon: category.icon || null,
          is_default: false,
        })
        .eq("id", existing.id)
        .eq("user_id", userId);
      if (error) throw error;
      savedCategoryIds.set(category.name, existing.id);
      continue;
    }

    const { data, error } = await supabase
      .from("categories")
      .insert({
        user_id: userId,
        name: category.name,
        type: category.type ?? "expense",
        icon: category.icon || null,
        is_default: false,
      })
      .select("id")
      .single();
    if (error) throw error;
    savedCategoryIds.set(category.name, data.id);
  }

  const categoryIds = Array.from(savedCategoryIds.values());
  const currentSubcategories = await getSubcategoryRows(categoryIds);
  for (const category of desired) {
    const categoryId = savedCategoryIds.get(category.name);
    if (!categoryId) {
      throw new Error(`No se encontró la categoría "${category.name}".`);
    }

    const currentNames = new Set(
      currentSubcategories
        .filter((subcategory) => subcategory.category_id === categoryId)
        .map((subcategory) => subcategory.name),
    );
    const nextNames = new Set(category.subcategories);
    const added = category.subcategories
      .filter((name) => !currentNames.has(name))
      .map((name) => ({ category_id: categoryId, name }));

    if (added.length > 0) {
      const { error } = await supabase.from("subcategories").insert(added);
      if (error) throw error;
    }

    const removedIds = currentSubcategories
      .filter(
        (subcategory) =>
          subcategory.category_id === categoryId &&
          !nextNames.has(subcategory.name),
      )
      .map((subcategory) => subcategory.id);
    if (removedIds.length > 0) {
      const { error } = await supabase
        .from("subcategories")
        .delete()
        .in("id", removedIds);
      if (error) throw error;
    }
  }

  return getCategories(userId);
}

import { supabase } from "./supabase";
import type { Category } from "../types";

interface CategoryRow {
  id: string;
  user_id: string | null;
  name: string;
  type: "income" | "expense";
  icon: string | null;
  is_default: boolean;
  base_category_id: string | null;
  is_active: boolean;
}

interface SubcategoryRow {
  id: string;
  category_id: string;
  name: string;
}

async function getCategoryRows(userId: string): Promise<CategoryRow[]> {
  const { data, error } = await supabase
    .from("categories")
    .select(
      "id,user_id,name,type,icon,is_default,base_category_id,is_active",
    )
    .or(`user_id.is.null,user_id.eq.${userId}`)
    .order("name");

  if (error) throw error;
  return (data ?? []) as CategoryRow[];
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
  return (data ?? []) as SubcategoryRow[];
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

  const hiddenDefaultIds = new Set(
    rows
      .filter(
        (row) =>
          row.user_id !== null &&
          row.is_default &&
          row.base_category_id &&
          !row.is_active,
      )
      .map((row) => row.base_category_id),
  );

  return rows
    .filter(
      (row) =>
        row.is_active &&
        !(row.user_id === null && hiddenDefaultIds.has(row.id)) &&
        !(
          row.user_id === null &&
          rows.some(
            (override) =>
              override.user_id !== null &&
              override.base_category_id === row.id,
          )
        ),
    )
    .map((row) => ({
      id: row.id,
      name: row.name,
      type: row.type,
      subcategories: namesByCategory.get(row.id) ?? [],
      isDefault: row.is_default,
      icon: row.icon ?? "",
      ...(row.base_category_id
        ? { baseCategoryId: row.base_category_id }
        : {}),
    }));
}

export async function getCategories(userId: string): Promise<Category[]> {
  const rows = await getCategoryRows(userId);
  const subcategories = await getSubcategoryRows(rows.map((row) => row.id));
  return mapCategories(rows, subcategories);
}

async function assertCategoryUnused(categoryIds: string[]): Promise<void> {
  if (categoryIds.length === 0) return;
  const { count, error } = await supabase
    .from("transactions")
    .select("id", { count: "exact", head: true })
    .in("category_id", categoryIds);

  if (error) throw error;
  if (count) {
    throw new Error(
      "No se puede eliminar esta categoría porque tiene movimientos asociados.",
    );
  }
}

async function assertSubcategoryUnused(subcategoryIds: string[]): Promise<void> {
  if (subcategoryIds.length === 0) return;
  const { count, error } = await supabase
    .from("transactions")
    .select("id", { count: "exact", head: true })
    .in("subcategory_id", subcategoryIds);

  if (error) throw error;
  if (count) {
    throw new Error(
      "No se puede eliminar esta subcategoría porque tiene movimientos asociados.",
    );
  }
}

async function syncSubcategories(
  categoryId: string,
  desiredNames: string[],
): Promise<void> {
  const current = await getSubcategoryRows([categoryId]);
  const currentNames = new Set(current.map((subcategory) => subcategory.name));
  const desired = Array.from(new Set(desiredNames));
  const addedNames = desired.filter((name) => !currentNames.has(name));
  const removed = current.filter(
    (subcategory) => !desired.includes(subcategory.name),
  );

  if (removed.length === 1 && addedNames.length === 1) {
    const { error } = await supabase
      .from("subcategories")
      .update({ name: addedNames[0] })
      .eq("id", removed[0].id);
    if (error) throw error;
    return;
  }

  await assertSubcategoryUnused(removed.map((subcategory) => subcategory.id));
  if (removed.length > 0) {
    const { error } = await supabase
      .from("subcategories")
      .delete()
      .in(
        "id",
        removed.map((subcategory) => subcategory.id),
      );
    if (error) throw error;
  }

  if (addedNames.length > 0) {
    const { error } = await supabase.from("subcategories").insert(
      addedNames.map((name) => ({ category_id: categoryId, name })),
    );
    if (error) throw error;
  }
}

export async function saveCustomCategories(
  userId: string,
  categories: Category[],
): Promise<Category[]> {
  const rows = await getCategoryRows(userId);
  const globalDefaults = rows.filter(
    (category) => category.user_id === null && category.is_default,
  );
  const existingUserRows = rows.filter(
    (category) => category.user_id === userId,
  );
  const subcategories = await getSubcategoryRows(rows.map((row) => row.id));
  const retainedUserIds = new Set<string>();
  const desiredIds = new Set(categories.map((category) => category.id));
  const desiredGlobalIds = new Set(
    categories
      .flatMap((category) =>
        category.baseCategoryId
          ? [category.baseCategoryId]
          : category.isDefault
            ? [category.id]
            : existingUserRows.flatMap((row) =>
                  row.name === category.name && row.base_category_id
                    ? [row.base_category_id]
                    : [],
              ),
      ),
  );

  for (const existing of existingUserRows) {
    const retained =
      desiredIds.has(existing.id) ||
      (existing.base_category_id !== null &&
        desiredGlobalIds.has(existing.base_category_id));
    if (retained) continue;

    const categoryIds = existing.base_category_id
      ? [existing.id, existing.base_category_id]
      : [existing.id];
    await assertCategoryUnused(categoryIds);
    await assertSubcategoryUnused(
      subcategories
        .filter((subcategory) =>
          categoryIds.includes(subcategory.category_id),
        )
        .map((subcategory) => subcategory.id),
    );
  }

  for (const base of globalDefaults) {
    if (desiredGlobalIds.has(base.id)) continue;
    const hasOverride = existingUserRows.some(
      (row) => row.base_category_id === base.id,
    );
    if (hasOverride) continue;
    await assertCategoryUnused([base.id]);
    await assertSubcategoryUnused(
      subcategories
        .filter((subcategory) => subcategory.category_id === base.id)
        .map((subcategory) => subcategory.id),
    );
  }

  for (const category of categories) {
    const baseId = category.baseCategoryId ?? category.id;
    const existing = category.isDefault
      ? existingUserRows.find(
          (row) =>
            row.id === category.id || row.base_category_id === baseId,
        )
      : existingUserRows.find(
          (row) =>
            row.id === category.id ||
            (!row.is_default && row.name === category.name),
        );
    if (!existing) continue;

    const current = subcategories.filter(
      (subcategory) => subcategory.category_id === existing.id,
    );
    const desiredNames = new Set(category.subcategories);
    const removed = current.filter(
      (subcategory) => !desiredNames.has(subcategory.name),
    );
    const added = category.subcategories.filter(
      (name) => !current.some((subcategory) => subcategory.name === name),
    );
    if (removed.length === 1 && added.length === 1) continue;
    await assertSubcategoryUnused(
      removed.map((subcategory) => subcategory.id),
    );
  }

  for (const category of categories) {
    let target: CategoryRow | undefined;
    let base: CategoryRow | undefined;

    if (category.isDefault) {
      base =
        globalDefaults.find(
          (row) =>
            row.id === (category.baseCategoryId ?? category.id) ||
            row.name === category.name,
        ) ??
        globalDefaults.find(
          (row) =>
            existingUserRows.some(
              (userRow) =>
                userRow.id === category.id &&
                userRow.base_category_id === row.id,
            ),
        );
      target = existingUserRows.find(
        (row) =>
          row.id === category.id ||
          (base && row.base_category_id === base.id),
      );

      if (!base) {
        throw new Error(`No se encontró la categoría base "${category.name}".`);
      }
      const baseCategory = base;

      if (!target) {
        const { data, error } = await supabase
          .from("categories")
          .insert({
            user_id: userId,
            base_category_id: baseCategory.id,
            name: baseCategory.name,
            type: baseCategory.type,
            icon: baseCategory.icon,
            is_default: true,
            is_active: true,
          })
          .select(
            "id,user_id,name,type,icon,is_default,base_category_id,is_active",
          )
          .single();
        if (error) throw error;
        target = data as CategoryRow;

        const baseSubcategories = subcategories
          .filter(
            (subcategory) => subcategory.category_id === baseCategory.id,
          )
          .map((subcategory) => ({
            category_id: target!.id,
            name: subcategory.name,
          }));
        if (baseSubcategories.length > 0) {
          const { error: insertError } = await supabase
            .from("subcategories")
            .insert(baseSubcategories);
          if (insertError) throw insertError;
        }
      }
    } else {
      target =
        existingUserRows.find((row) => row.id === category.id) ??
        existingUserRows.find(
          (row) =>
            row.name === category.name &&
            (!row.is_default || !row.is_active),
        );
      if (!target) {
        const { data, error } = await supabase
          .from("categories")
          .insert({
            user_id: userId,
            name: category.name,
            type: category.type ?? "expense",
            icon: category.icon || null,
            is_default: false,
            is_active: true,
          })
          .select(
            "id,user_id,name,type,icon,is_default,base_category_id,is_active",
          )
          .single();
        if (error) throw error;
        target = data as CategoryRow;
      }
    }

    if (!target) throw new Error(`No se pudo guardar "${category.name}".`);
    const { error } = await supabase
      .from("categories")
      .update({
        name: category.name,
        type: category.type ?? "expense",
        icon: category.icon || null,
        is_default: category.isDefault,
        is_active: true,
      })
      .eq("id", target.id)
      .eq("user_id", userId);
    if (error) throw error;

    retainedUserIds.add(target.id);
    await syncSubcategories(target.id, category.subcategories);
  }

  for (const base of globalDefaults) {
    if (desiredGlobalIds.has(base.id)) continue;
    let tombstone = existingUserRows.find(
      (row) => row.base_category_id === base.id,
    );
    if (!tombstone) {
      const { data, error } = await supabase
        .from("categories")
        .insert({
          user_id: userId,
          base_category_id: base.id,
          name: base.name,
          type: base.type,
          icon: base.icon,
          is_default: true,
          is_active: false,
        })
        .select(
          "id,user_id,name,type,icon,is_default,base_category_id,is_active",
        )
        .single();
      if (error) throw error;
      tombstone = data as CategoryRow;
    }
    const { error } = await supabase
      .from("categories")
      .update({ is_active: false })
      .eq("id", tombstone.id)
      .eq("user_id", userId);
    if (error) throw error;
    retainedUserIds.add(tombstone.id);
  }

  for (const existing of existingUserRows) {
    if (retainedUserIds.has(existing.id)) continue;
    if (existing.base_category_id) {
      const { error } = await supabase
        .from("categories")
        .update({ is_active: false })
        .eq("id", existing.id)
        .eq("user_id", userId);
      if (error) throw error;
    } else {
      const { error } = await supabase
        .from("categories")
        .delete()
        .eq("id", existing.id)
        .eq("user_id", userId);
      if (error) throw error;
    }
  }

  return getCategories(userId);
}

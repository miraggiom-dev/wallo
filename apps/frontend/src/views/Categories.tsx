import { useContext, useState } from "react";
import { AppContext } from "../App";
import {
  Alert,
  Btn,
  CatIcon,
  CATEGORY_ICON_OPTIONS,
  Input,
  Modal,
  Select,
  useC,
} from "../components/UI";
import { uid } from "../store";
import type { Category } from "../types";
import {
  CheckCheckIcon,
  CheckIcon,
  ChevronLeft,
  ChevronRight,
  Search,
  Trash,
  Trash2,
} from "lucide-react";

const ICONS_PER_PAGE = 6;
const CATEGORY_FILTERS = [
  { value: "all", label: "Todas" },
  { value: "income", label: "Ingresos" },
  { value: "expense", label: "Egresos" },
] as const;

export function CategoriesView() {
  const C = useC();
  const ctx = useContext(AppContext)!;
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<
    (typeof CATEGORY_FILTERS)[number]["value"]
  >("all");
  const [name, setName] = useState("");
  const [type, setType] = useState<"income" | "expense">("expense");
  const [icon, setIcon] = useState(CATEGORY_ICON_OPTIONS[0].id);
  const [iconPage, setIconPage] = useState(0);
  const [iconSearch, setIconSearch] = useState("");
  const [subcategories, setSubcategories] = useState<string[]>([]);
  const [newSubcategory, setNewSubcategory] = useState("");
  const [error, setError] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [deleteSuccess, setDeleteSuccess] = useState("");
  const [categoryToDelete, setCategoryToDelete] = useState<Category | null>(
    null,
  );
  const [deleting, setDeleting] = useState(false);
  const [saving, setSaving] = useState(false);
  const normalizedIconSearch = iconSearch
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
  const filteredIcons = CATEGORY_ICON_OPTIONS.filter(({ id, label }) =>
    `${label} ${id}`
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .includes(normalizedIconSearch),
  );
  const iconPageCount = Math.max(
    1,
    Math.ceil(filteredIcons.length / ICONS_PER_PAGE),
  );
  const visibleIcons = filteredIcons.slice(
    iconPage * ICONS_PER_PAGE,
    (iconPage + 1) * ICONS_PER_PAGE,
  );
  const filteredCategories = ctx.categories.filter(
    (category) =>
      categoryFilter === "all" ||
      (category.type ?? "expense") === categoryFilter,
  );

  function openEditor(category?: Category) {
    setEditorOpen(true);
    setEditing(category ?? null);
    setName(category?.name ?? "");
    setType(category?.type ?? "expense");
    const legacyIcons: Record<string, string> = {
      "icon-comida": "utensils",
      "icon-transporte": "car",
      "icon-salud": "health",
      "icon-entretenimiento": "tv",
      "icon-servicios": "services",
      "icon-salario": "wallet",
      "icon-freelance": "laptop",
      "icon-otros": "cash",
    };
    const selectedIcon = category
      ? legacyIcons[category.icon] ??
        (category.icon || CATEGORY_ICON_OPTIONS[0].id)
      : CATEGORY_ICON_OPTIONS[0].id;
    setIcon(selectedIcon);
    setIconSearch("");
    const selectedIconIndex = CATEGORY_ICON_OPTIONS.findIndex(
      (option) => option.id === selectedIcon,
    );
    setIconPage(
      selectedIconIndex < 0
        ? 0
        : Math.floor(selectedIconIndex / ICONS_PER_PAGE),
    );
    setSubcategories(category ? [...category.subcategories] : []);
    setNewSubcategory("");
    setError("");
  }

  function addSubcategory() {
    const value = newSubcategory.trim();
    if (!value) return;
    if (
      subcategories.some(
        (subcategory) => subcategory.toLowerCase() === value.toLowerCase(),
      )
    ) {
      setError("Ya existe esa subcategoría.");
      return;
    }
    setSubcategories((current) => [...current, value]);
    setNewSubcategory("");
    setError("");
  }

  async function saveCategory(event: React.FormEvent) {
    event.preventDefault();
    const normalizedName = name.trim();
    if (!normalizedName) {
      setError("Escribe un nombre para la categoría.");
      return;
    }
    if (
      ctx.categories.some(
        (category) =>
          category.id !== editing?.id &&
          category.name.toLowerCase() === normalizedName.toLowerCase(),
      )
    ) {
      setError("Ya existe una categoría con ese nombre.");
      return;
    }
    const normalizedSubcategories = subcategories
      .map((subcategory) => subcategory.trim())
      .filter(Boolean);
    if (
      normalizedSubcategories.some(
        (subcategory, index) =>
          normalizedSubcategories.findIndex(
            (value) => value.toLowerCase() === subcategory.toLowerCase(),
          ) !== index,
      )
    ) {
      setError("No puede haber subcategorías repetidas.");
      return;
    }

    const updated: Category = {
      id: editing?.id ?? uid(),
      name: normalizedName,
      type,
      icon,
      subcategories: normalizedSubcategories,
      isDefault: editing?.isDefault ?? false,
      ...(editing?.baseCategoryId
        ? { baseCategoryId: editing.baseCategoryId }
        : {}),
    };
    const nextCategories = editing
      ? ctx.categories.map((category) =>
          category.id === editing.id ? updated : category,
        )
      : [...ctx.categories, updated];

    setSaving(true);
    setError("");
    try {
      await ctx.updateCategories(nextCategories);
      setEditorOpen(false);
      setEditing(null);
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "No se pudo guardar la categoría.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function deleteCategory() {
    if (!categoryToDelete || deleting) return;
    const category = categoryToDelete;
    setDeleteError("");
    setDeleteSuccess("");
    setDeleting(true);
    try {
      await ctx.updateCategories(
        ctx.categories.filter((current) => current.id !== category.id),
      );
      setCategoryToDelete(null);
      setDeleteSuccess(
        `La categoría "${category.name}" se eliminó correctamente.`,
      );
    } catch (deleteError) {
      setCategoryToDelete(null);
      setDeleteError(
        deleteError instanceof Error
          ? deleteError.message
          : "No se pudo eliminar la categoría.",
      );
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div style={{ padding: "20px 16px 32px", maxWidth: 760, margin: "0 auto" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          marginBottom: 20,
        }}
      >
        <div>
          <h2
            style={{
              margin: 0,
              fontSize: 24,
              fontWeight: 800,
              fontFamily: C.display,
              color: C.text,
            }}
          >
            Mis categorías
          </h2>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: C.muted }}>
            Administra categorías, iconos y subcategorías.
          </p>
        </div>
        <Btn size="sm" onClick={() => openEditor()}>
          + Nueva
        </Btn>
      </div>

      {error && (
        <div style={{ marginBottom: 20 }}>
          <Alert msg={error} />
        </div>
      )}
      {deleteError && (
        <div role="alert" style={{ marginBottom: 24 }}>
          <Alert msg={deleteError} />
        </div>
      )}
      {deleteSuccess && (
        <div
          role="status"
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            marginBottom: 24,
          }}
        >
          <CheckCheckIcon size={20} color={C.income} aria-hidden="true" />
          <div style={{ flex: 1 }}>
            <Alert msg={deleteSuccess} type="success" />
          </div>
        </div>
      )}

      <div
        role="group"
        aria-label="Filtrar categorías por tipo"
        style={{
          display: "flex",
          gap: 4,
          padding: 4,
          marginBottom: 14,
          background: C.surface2,
          border: `1px solid ${C.border}`,
          borderRadius: 13,
        }}
      >
        {CATEGORY_FILTERS.map((filter) => {
          const selected = categoryFilter === filter.value;
          return (
            <button
              key={filter.value}
              type="button"
              aria-pressed={selected}
              onClick={() => setCategoryFilter(filter.value)}
              style={{
                flex: 1,
                minHeight: 38,
                padding: "8px 10px",
                border: "none",
                borderRadius: 10,
                background: selected ? C.primary : "transparent",
                color: selected ? "#fff" : C.muted,
                fontSize: 13,
                fontWeight: selected ? 700 : 500,
                fontFamily: C.body,
                cursor: "pointer",
                transition: "all 0.15s",
              }}
            >
              {filter.label}
            </button>
          );
        })}
      </div>

      <div style={{ display: "grid", gap: 12 }}>
        {filteredCategories.length === 0 ? (
          <p style={{ color: C.muted, fontSize: 13, textAlign: "center" }}>
            No hay categorías para este filtro.
          </p>
        ) : (
          filteredCategories.map((category) => (
          <article
            key={category.id}
            style={{
              background: C.surface,
              border: `1px solid ${C.border}`,
              borderRadius: 16,
              padding: 16,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  minWidth: 0,
                }}
              >
                <div
                  style={{
                    width: 42,
                    height: 42,
                    flexShrink: 0,
                    borderRadius: 13,
                    background: `${C.primary}20`,
                    color: C.primary,
                    display: "grid",
                    placeItems: "center",
                  }}
                >
                  <CatIcon name={category.name} icon={category.icon} size={20} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <h3
                    style={{
                      margin: 0,
                      color: C.text,
                      fontSize: 15,
                      overflowWrap: "anywhere",
                    }}
                  >
                    {category.name}
                  </h3>
                  <span style={{ fontSize: 12, color: C.muted }}>
                    {category.type === "income" ? "Ingreso" : "Gasto"}
                    {category.isDefault ? " · Predeterminada" : ""}
                  </span>
                </div>
              </div>
              <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
                <Btn
                  size="sm"
                  variant="secondary"
                  onClick={() => openEditor(category)}
                >
                  Editar
                </Btn>
                <Btn
                  size="sm"
                  variant="danger"
                  onClick={() => {
                    setDeleteError("");
                    setDeleteSuccess("");
                    setCategoryToDelete(category);
                  }}
                >
                  Eliminar
                </Btn>
              </div>
            </div>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 6,
                marginTop: 12,
              }}
            >
              {category.subcategories.length === 0 ? (
                <span style={{ fontSize: 12, color: C.muted }}>
                  Sin subcategorías
                </span>
              ) : (
                category.subcategories.map((subcategory) => (
                  <span
                    key={subcategory}
                    style={{
                      borderRadius: 999,
                      padding: "5px 10px",
                      background: C.surface2,
                      color: C.muted,
                      fontSize: 12,
                    }}
                  >
                    {subcategory}
                  </span>
                ))
              )}
            </div>
          </article>
          ))
        )}
      </div>

      {editorOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="category-editor-title"
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 100,
            background: "rgba(0,0,0,0.65)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            padding: 16,
          }}
        >
          <form
            onSubmit={(event) => void saveCategory(event)}
            style={{
              width: "100%",
              maxWidth: 520,
              maxHeight: "90vh",
              overflowY: "auto",
              background: C.surface,
              border: `1px solid ${C.border}`,
              borderRadius: 20,
              padding: 22,
              display: "grid",
              gap: 16,
            }}
          >
            <h3
              id="category-editor-title"
              style={{ margin: 0, color: C.text, fontFamily: C.display }}
            >
              {editing ? "Editar categoría" : "Nueva categoría"}
            </h3>
            <Input
              label="Nombre"
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={50}
              autoFocus
            />
            <Select
              label="Tipo"
              value={type}
              onChange={(event) =>
                setType(event.target.value as "income" | "expense")
              }
            >
              <option value="expense">Gasto</option>
              <option value="income">Ingreso</option>
            </Select>

            <div>
              <p
                style={{
                  margin: "0 0 8px",
                  color: C.muted,
                  fontSize: 11,
                  fontWeight: 600,
                  textTransform: "uppercase",
                }}
              >
                Elige un icono
              </p>
              <Input
                label="Buscar icono"
                placeholder="Ej. comida, auto, hogar…"
                value={iconSearch}
                onChange={(event) => {
                  setIconSearch(event.target.value);
                  setIconPage(0);
                }}
                suffix={<Search size={16} aria-hidden="true" />}
              />
              {filteredIcons.length === 0 ? (
                <p style={{ color: C.muted, fontSize: 13, margin: "12px 0 0" }}>
                  No se encontraron iconos.
                </p>
              ) : (
                <>
                  <div
                    role="group"
                    aria-label="Iconos de categoría"
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                      gap: 8,
                      marginTop: 10,
                    }}
                  >
                    {visibleIcons.map(({ id, label, Icon }) => (
                      <button
                        key={id}
                        type="button"
                        aria-label={`Elegir icono ${label}`}
                        aria-pressed={icon === id}
                        title={label}
                        onClick={() => setIcon(id)}
                        style={{
                          height: 52,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          border: `1px solid ${icon === id ? C.primary : C.border}`,
                          borderRadius: 12,
                          background:
                            icon === id ? `${C.primary}22` : C.surface2,
                          color: icon === id ? C.primary : C.muted,
                          cursor: "pointer",
                        }}
                      >
                        <Icon size={22} aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                  {iconPageCount > 1 && (
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        marginTop: 8,
                      }}
                    >
                      <button
                        type="button"
                        aria-label="Iconos anteriores"
                        onClick={() =>
                          setIconPage((page) => Math.max(0, page - 1))
                        }
                        disabled={iconPage === 0}
                        style={{
                          width: 36,
                          height: 32,
                          display: "grid",
                          placeItems: "center",
                          border: `1px solid ${C.border}`,
                          borderRadius: 10,
                          background: C.surface2,
                          color: iconPage === 0 ? C.mutedDark : C.text,
                          cursor: iconPage === 0 ? "not-allowed" : "pointer",
                        }}
                      >
                        <ChevronLeft size={18} />
                      </button>
                      <span
                        aria-live="polite"
                        style={{ color: C.muted, fontSize: 12 }}
                      >
                        {iconPage + 1} / {iconPageCount}
                      </span>
                      <button
                        type="button"
                        aria-label="Más iconos"
                        onClick={() =>
                          setIconPage((page) =>
                            Math.min(iconPageCount - 1, page + 1),
                          )
                        }
                        disabled={iconPage >= iconPageCount - 1}
                        style={{
                          width: 36,
                          height: 32,
                          display: "grid",
                          placeItems: "center",
                          border: `1px solid ${C.border}`,
                          borderRadius: 10,
                          background: C.surface2,
                          color:
                            iconPage >= iconPageCount - 1
                              ? C.mutedDark
                              : C.text,
                          cursor:
                            iconPage >= iconPageCount - 1
                              ? "not-allowed"
                              : "pointer",
                        }}
                      >
                        <ChevronRight size={18} />
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>

            <div>
              <p
                style={{
                  margin: "0 0 8px",
                  color: C.muted,
                  fontSize: 11,
                  fontWeight: 600,
                  textTransform: "uppercase",
                }}
              >
                Subcategorías
              </p>
              <div style={{ display: "grid", gap: 8 }}>
                {subcategories.map((subcategory, index) => (
                  <div
                    key={`${index}-${subcategory}`}
                    style={{ display: "flex", alignItems: "center", gap: 8 }}
                  >
                    <Input
                      label={`Subcategoría ${index + 1}`}
                      value={subcategory}
                      maxLength={50}
                      onChange={(event) =>
                        setSubcategories((current) =>
                          current.map((item, itemIndex) =>
                            itemIndex === index ? event.target.value : item,
                          ),
                        )
                      }
                    />
                    <Btn
                      size="sm"
                      variant="danger"
                      onClick={() =>
                        setSubcategories((current) =>
                          current.filter((_, itemIndex) => itemIndex !== index),
                        )
                      }
                    >
                      <Trash2 size={16} />
                    </Btn>
                  </div>
                ))}
                <div style={{ display: "flex", alignItems: "end", gap: 8 }}>
                  <Input
                    label="Agregar subcategoría"
                    value={newSubcategory}
                    maxLength={50}
                    onChange={(event) => setNewSubcategory(event.target.value)}
                  />
                  <Btn
                    type="button"
                    variant="secondary"
                    onClick={addSubcategory}
                  >
                    <CheckIcon size={17} />
                  </Btn>
                </div>
              </div>
            </div>

            {error && <Alert msg={error} />}
            <div style={{ display: "flex", gap: 10 }}>
              <Btn type="submit" fullWidth disabled={saving}>
                {saving ? "Guardando…" : "Guardar"}
              </Btn>
              <Btn
                type="button"
                variant="ghost"
                fullWidth
                onClick={() => setEditorOpen(false)}
              >
                Cancelar
              </Btn>
            </div>
          </form>
        </div>
      ) : null}
      {categoryToDelete && (
        <Modal
          title="Eliminar categoría"
          onClose={() => {
            if (!deleting) setCategoryToDelete(null);
          }}
        >
          <p style={{ margin: "0 0 10px", color: C.text, fontSize: 14 }}>
            ¿Seguro que quieres eliminar la categoría{" "}
            <strong>{categoryToDelete.name}</strong>?
          </p>
          <p
            style={{
              margin: "0 0 24px",
              color: C.muted,
              fontSize: 15,
              lineHeight: 1.5,
            }}
          >
            También se eliminarán sus subcategorías. Si tiene movimientos
            asociados, no se podrá eliminar y el historial se conservará.
          </p>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
            <Btn
              type="button"
              variant="ghost"
              disabled={deleting}
              onClick={() => setCategoryToDelete(null)}
            >
              Cancelar
            </Btn>
            <Btn
              type="button"
              variant="danger"
              disabled={deleting}
              onClick={() => void deleteCategory()}
            >
              <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                <Trash size={16} aria-hidden="true" />
                {deleting ? "Eliminando…" : "Eliminar"}
              </span>
            </Btn>
          </div>
        </Modal>
      )}
    </div>
  );
}

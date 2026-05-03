"use client";

import { useCallback } from "react";
import AsyncSelect from "react-select/async";
import { axiosInstance } from "@/utils/axios-instance";
import { ANNOUNCEMENTS_SERVICE_URL } from "@/config/services";

interface AnnouncementOption {
  value: string;
  label: string;
}

interface Props {
  value: string[];
  onChange: (ids: string[]) => void;
  /** Limite haute : 1 pour ANNOUNCEMENT, illimité (mais >= 2 attendu) pour ANNOUNCEMENTS. */
  maxSelected?: number;
  placeholder?: string;
}

/**
 * Sélecteur multi pour les annonces : interroge `announcements/search` et
 * retourne `{ id, title }` mappés vers `{ value, label }`.
 *
 * Le composant ne fait QUE rendre la sélection : la cohérence avec `targetType`
 * (>=2 IDs pour ANNOUNCEMENTS, exactement 1 pour ANNOUNCEMENT) est laissée au
 * parent pour pouvoir afficher des messages d'erreur précis.
 */
export default function AnnouncementMultiSelect({
  value,
  onChange,
  maxSelected,
  placeholder = "Rechercher une annonce…",
}: Props) {
  const loadOptions = useCallback(
    async (input: string): Promise<AnnouncementOption[]> => {
      const q = input.trim();
      if (q.length < 2) return [];

      try {
        const res = await axiosInstance.get(
          `${ANNOUNCEMENTS_SERVICE_URL}/announcements/search`,
          { params: { q, page: 1, limit: 20 } },
        );
        const list = res.data?.results ?? res.data?.data ?? res.data ?? [];
        return (Array.isArray(list) ? list : [])
          .map((a: { id?: string; title?: string }) =>
            a.id
              ? { value: String(a.id), label: a.title ?? String(a.id) }
              : null,
          )
          .filter((o): o is AnnouncementOption => o !== null);
      } catch {
        return [];
      }
    },
    [],
  );

  // Pour réafficher les valeurs déjà sélectionnées on n'a pas le `title` à portée :
  // on les affiche par leur ID (suffisant pour de l'admin). Au moment d'éditer une
  // slide existante, c'est l'ID qui est stocké en DB de toute façon.
  const valueOptions: AnnouncementOption[] = value.map((id) => ({
    value: id,
    label: id,
  }));

  return (
    <AsyncSelect
      isMulti
      cacheOptions
      defaultOptions={false}
      loadOptions={loadOptions}
      value={valueOptions}
      onChange={(selected) => {
        const ids = (selected ?? []).map((s) => s.value);
        if (maxSelected && ids.length > maxSelected) {
          onChange(ids.slice(0, maxSelected));
        } else {
          onChange(ids);
        }
      }}
      placeholder={placeholder}
      noOptionsMessage={({ inputValue }) =>
        inputValue.length < 2
          ? "Tapez au moins 2 caractères"
          : "Aucune annonce trouvée"
      }
      classNames={{
        control: () =>
          "!bg-base-100 !border-base-300 !min-h-[2.5rem] hover:!border-primary",
        menu: () => "!bg-base-100 !border !border-base-300 !z-50",
        option: ({ isFocused }) =>
          isFocused ? "!bg-primary/10" : "!bg-transparent",
        multiValue: () => "!bg-primary/20 !rounded",
      }}
    />
  );
}

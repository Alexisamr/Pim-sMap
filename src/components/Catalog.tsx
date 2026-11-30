import React, { useMemo, useState } from 'react';
import { Award, Plus, Search, Store } from 'lucide-react';
import type { Releve } from '../types';
import {
  computeCatalogStats,
  formatDateCourte,
  formatPrix,
  getParfumAccent,
} from '../utils/pricing';

interface CatalogProps {
  parfums: string[];
  releves: Releve[];
  onAddParfum: (name: string) => void;
  onAddPriceForParfum: (parfum: string) => void;
}

export const Catalog: React.FC<CatalogProps> = ({
  parfums,
  releves,
  onAddParfum,
  onAddPriceForParfum,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState<string>('ALL');
  const [newParfumName, setNewParfumName] = useState('');
  const [showAddParfum, setShowAddParfum] = useState(false);

  const stats = useMemo(
    () => computeCatalogStats(parfums, releves),
    [parfums, releves]
  );

  const filteredStats = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return stats.filter((item) => {
      if (selectedFilter !== 'ALL' && item.parfum !== selectedFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.parfum.toLowerCase().includes(q) ||
        (item.meilleurMagasin?.nomMagasin.toLowerCase().includes(q) ?? false) ||
        (item.meilleurMagasin?.enseigne.toLowerCase().includes(q) ?? false)
      );
    });
  }, [stats, searchQuery, selectedFilter]);

  const handleCreateParfum = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newParfumName.trim();
    if (!cleaned) return;
    onAddParfum(cleaned);
    setNewParfumName('');
    setShowAddParfum(false);
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-5 pb-28 md:px-8 md:pt-8 md:pb-12">
      {/* En-tête et bouton ajout parfum */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#2E1A14] sm:text-3xl dark:text-[#FAF0E6]">
            Catalogue des Pim's
          </h1>
          <p className="mt-1 text-sm text-[#6B4E3F] dark:text-[#C8AE9E]">
            Comparez le prix moyen, le meilleur bon plan et le prix maximum par parfum.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddParfum((prev) => !prev)}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-2xl border border-[#E7D5C1] bg-white px-4 py-2 text-sm font-semibold text-[#4A2518] transition-colors hover:bg-[#FFF2E4] whitespace-nowrap shrink-0 dark:border-[#493227] dark:bg-[#241712] dark:text-[#FAF0E6] dark:hover:bg-[#35231B]"
        >
          <Plus className="h-4 w-4 text-[#D94E04]" />
          <span>Ajouter un parfum</span>
        </button>
      </div>

      {/* Formulaire pliable pour enrichir le catalogue */}
      {showAddParfum && (
        <form
          onSubmit={handleCreateParfum}
          className="mt-4 flex flex-col gap-2.5 rounded-3xl border border-[#ECDCC9] bg-white p-4 sm:flex-row sm:items-center dark:border-[#3D2920] dark:bg-[#241712]"
        >
          <label htmlFor="new-parfum-input" className="sr-only">
            Nom du nouveau parfum
          </label>
          <input
            id="new-parfum-input"
            type="text"
            value={newParfumName}
            onChange={(e) => setNewParfumName(e.target.value)}
            placeholder="Ex. Cerise, Chocolat Noir, Abricot..."
            className="min-h-[46px] flex-1 rounded-2xl border border-[#DFCBB5] bg-[#FFFDF9] px-4 text-sm text-[#2E1A14] placeholder:text-[#A48878] focus:border-[#D94E04] focus:outline-none dark:border-[#4B3429] dark:bg-[#1A110D] dark:text-[#FAF0E6]"
          />
          <button
            type="submit"
            className="min-h-[46px] rounded-2xl bg-[#D94E04] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#B84102] whitespace-nowrap"
          >
            Ajouter au catalogue
          </button>
        </form>
      )}

      {/* Recherche + filtres par parfum */}
      <div className="mt-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="relative flex-1 md:max-w-md">
          <Search
            className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[#8B6B5B]"
            aria-hidden="true"
          />
          <label htmlFor="catalog-search" className="sr-only">
            Rechercher un parfum ou un magasin
          </label>
          <input
            id="catalog-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher un parfum ou un magasin..."
            className="min-h-[46px] w-full rounded-2xl border border-[#E5D3BE] bg-white pr-4 pl-11 text-sm text-[#2E1A14] placeholder:text-[#A48878] focus:border-[#D94E04] focus:outline-none focus:ring-2 focus:ring-[#D94E04]/20 dark:border-[#3D2920] dark:bg-[#241712] dark:text-[#FAF0E6]"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedFilter('ALL')}
            className={`min-h-[42px] shrink-0 rounded-2xl px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              selectedFilter === 'ALL'
                ? 'bg-[#4A2518] text-[#FFF9F0] dark:bg-[#E85D04] dark:text-white'
                : 'bg-white text-[#5A3E32] border border-[#ECDCC9] hover:bg-[#FFF2E4] dark:border-[#3D2920] dark:bg-[#241712] dark:text-[#DEC9BC]'
            }`}
          >
            Tous ({stats.length})
          </button>
          {stats.map((s) => (
            <button
              key={s.parfum}
              type="button"
              onClick={() => setSelectedFilter(s.parfum)}
              className={`min-h-[42px] shrink-0 rounded-2xl px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                selectedFilter === s.parfum
                  ? 'bg-[#D94E04] text-white'
                  : 'bg-white text-[#5A3E32] border border-[#ECDCC9] hover:bg-[#FFF2E4] dark:border-[#3D2920] dark:bg-[#241712] dark:text-[#DEC9BC]'
              }`}
            >
              {s.parfum.replace(/^Pim's\s+/i, '')}
            </button>
          ))}
        </div>
      </div>

      {/* Grille des fiches parfums */}
      {filteredStats.length === 0 ? (
        <div className="mt-8 rounded-3xl border border-[#ECDCC9] bg-white p-8 text-center dark:border-[#3D2920] dark:bg-[#241712]">
          <p className="text-sm font-medium text-[#5A3E32] dark:text-[#DEC9BC]">
            Aucun parfum ne correspond à « {searchQuery} ».
          </p>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredStats.map((item) => {
            const accent = getParfumAccent(item.parfum);
            return (
              <article
                key={item.parfum}
                className="flex flex-col justify-between rounded-3xl border border-[#ECDCC9] bg-white p-5 shadow-xs transition-colors dark:border-[#3D2920] dark:bg-[#241712]"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${accent.bg}`}
                        aria-hidden="true"
                      >
                        <span
                          className="h-4 w-4 rounded-full"
                          style={{ backgroundColor: accent.dot }}
                        />
                      </div>
                      <div>
                        <h2 className="font-display text-lg font-bold text-[#2E1A14] dark:text-[#FAF0E6]">
                          {item.parfum}
                        </h2>
                        <p className="text-xs text-[#7A5B4B] tabular-nums dark:text-[#C8AE9E]">
                          {item.nombreReleves} relevé
                          {item.nombreReleves > 1 ? 's' : ''} enregistré
                          {item.nombreReleves > 1 ? 's' : ''}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onAddPriceForParfum(item.parfum)}
                      aria-label={`Ajouter un prix pour ${item.parfum}`}
                      className="inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-2xl bg-[#FFF2E4] px-3 py-2 text-xs font-semibold text-[#B84102] hover:bg-[#FDE2C4] dark:bg-[#3A2215] dark:text-[#FDBA74] dark:hover:bg-[#4B2C1B]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Relever</span>
                    </button>
                  </div>

                  {/* Statistiques Min / Moyen / Max */}
                  {item.prixMoyen !== null &&
                  item.prixMin !== null &&
                  item.prixMax !== null ? (
                    <>
                      <div className="mt-5 grid grid-cols-3 divide-x divide-[#F2E6D8] border-y border-[#F2E6D8] py-3.5 dark:divide-[#3A271E] dark:border-[#3A271E]">
                        <div className="pr-3">
                          <p className="text-xs text-[#7A5B4B] dark:text-[#C8AE9E]">
                            Prix min.
                          </p>
                          <p className="mt-0.5 text-lg font-bold text-[#15803D] tabular-nums dark:text-[#4ADE80]">
                            {formatPrix(item.prixMin)}
                          </p>
                        </div>
                        <div className="px-3">
                          <p className="text-xs text-[#7A5B4B] dark:text-[#C8AE9E]">
                            Prix moyen
                          </p>
                          <p className="mt-0.5 text-lg font-bold text-[#2E1A14] tabular-nums dark:text-[#FAF0E6]">
                            {formatPrix(item.prixMoyen)}
                          </p>
                        </div>
                        <div className="pl-3">
                          <p className="text-xs text-[#7A5B4B] dark:text-[#C8AE9E]">
                            Prix max.
                          </p>
                          <p className="mt-0.5 text-lg font-bold text-[#B91C1C] tabular-nums dark:text-[#F87171]">
                            {formatPrix(item.prixMax)}
                          </p>
                        </div>
                      </div>

                      {/* Mise en évidence du meilleur prix */}
                      {item.meilleurMagasin && (
                        <div className="mt-4 flex items-start gap-2.5 rounded-2xl bg-[#F0FDF4] px-3.5 py-3 dark:bg-[#102A1B]">
                          <Award className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D] dark:text-[#4ADE80]" />
                          <div className="min-w-0 text-xs">
                            <p className="font-bold text-[#15803D] dark:text-[#4ADE80]">
                              Meilleur prix chez {item.meilleurMagasin.nomMagasin}
                            </p>
                            <p className="mt-0.5 text-[#166534] dark:text-[#BBF7D0]">
                              {item.meilleurMagasin.enseigne} ·{' '}
                              {item.meilleurMagasin.format} ·{' '}
                              {formatDateCourte(item.meilleurMagasin.date)}
                            </p>
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="mt-5 flex items-center gap-2 rounded-2xl bg-[#FFF9F0] px-4 py-3 text-xs text-[#7A5B4B] dark:bg-[#1E1410] dark:text-[#C8AE9E]">
                      <Store className="h-4 w-4 shrink-0" />
                      <span>
                        Aucun prix enregistré pour ce parfum pour l'instant.
                      </span>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

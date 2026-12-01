import React, { useMemo, useState } from 'react';
import { Award, Plus, Store } from 'lucide-react';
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
  onAddPriceForParfum: (parfum: string) => void;
}

export const Catalog: React.FC<CatalogProps> = ({
  parfums,
  releves,
  onAddPriceForParfum,
}) => {
  const [selectedFilter, setSelectedFilter] = useState<string>('ALL');

  const stats = useMemo(
    () => computeCatalogStats(parfums, releves),
    [parfums, releves]
  );

  const filteredStats = useMemo(() => {
    if (selectedFilter === 'ALL') return stats;
    return stats.filter((item) => item.parfum === selectedFilter);
  }, [stats, selectedFilter]);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-5 pb-28 md:px-8 md:pt-8 md:pb-12">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#2E1A14] sm:text-3xl dark:text-[#FAF0E6]">
          Catalogue des Pim's
        </h1>
        <p className="mt-1 text-sm text-[#6B4E3F] dark:text-[#C8AE9E]">
          Comparez le prix moyen, le meilleur bon plan et le prix maximum par parfum.
        </p>
      </div>

      {/* Filtres rapides par parfum */}
      <div className="mt-5 flex items-center gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setSelectedFilter('ALL')}
          className={`min-h-[42px] shrink-0 rounded-2xl px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
            selectedFilter === 'ALL'
              ? 'bg-[#4A2518] text-[#FFF9F0] dark:bg-[#E85D04] dark:text-white'
              : 'bg-white text-[#5A3E32] border border-[#ECDCC9] hover:bg-[#FFF2E4] dark:border-[#3D2920] dark:bg-[#241712] dark:text-[#DEC9BC] dark:hover:bg-[#332119]'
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
                : 'bg-white text-[#5A3E32] border border-[#ECDCC9] hover:bg-[#FFF2E4] dark:border-[#3D2920] dark:bg-[#241712] dark:text-[#DEC9BC] dark:hover:bg-[#332119]'
            }`}
          >
            {s.parfum.replace(/^Pim's\s+/i, '')}
          </button>
        ))}
      </div>

      {/* Grille des fiches parfums */}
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
    </div>
  );
};

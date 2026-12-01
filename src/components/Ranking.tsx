import React, { useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Building2,
  Crown,
  Trophy,
  Users,
} from 'lucide-react';
import type { DeviceProfile, Releve, SelectedStoreDraft } from '../types';
import {
  computeContributorRankings,
  computeRankings,
  formatPrix,
  getPriceLevelLabel,
} from '../utils/pricing';

interface RankingProps {
  releves: Releve[];
  devices: DeviceProfile[];
  currentClientId: string;
  onAddPriceInStore: (store: SelectedStoreDraft) => void;
}

export const Ranking: React.FC<RankingProps> = ({
  releves,
  devices,
  currentClientId,
  onAddPriceInStore,
}) => {
  const [rankingTab, setRankingTab] = useState<'cheapest' | 'expensive'>(
    'cheapest'
  );

  const { globalAverage, cheapestTop10, expensiveTop10, byEnseigne } = useMemo(
    () => computeRankings(releves),
    [releves]
  );

  const contributors = useMemo(
    () => computeContributorRankings(releves, devices),
    [releves, devices]
  );

  const activeList = rankingTab === 'cheapest' ? cheapestTop10 : expensiveTop10;
  const maxEnseigneAvg = useMemo(
    () => Math.max(...byEnseigne.map((e) => e.prixMoyen), 1),
    [byEnseigne]
  );

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-5 pb-28 md:px-8 md:pt-8 md:pb-12">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#2E1A14] sm:text-3xl dark:text-[#FAF0E6]">
          Classement des magasins
        </h1>
        <p className="mt-1 text-sm text-[#6B4E3F] dark:text-[#C8AE9E]">
          Où trouver les Pim's les moins chers et comment se positionnent les enseignes.
        </p>
      </div>

      {/* Synthèse globale */}
      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-3xl border border-[#ECDCC9] bg-white p-4 dark:border-[#3D2920] dark:bg-[#241712]">
          <p className="text-xs text-[#7A5B4B] dark:text-[#C8AE9E]">
            Prix moyen global
          </p>
          <p className="mt-1 font-display text-2xl font-bold text-[#2E1A14] tabular-nums dark:text-[#FAF0E6]">
            {globalAverage > 0 ? formatPrix(globalAverage) : '—'}
          </p>
        </div>

        <div className="rounded-3xl border border-[#ECDCC9] bg-white p-4 dark:border-[#3D2920] dark:bg-[#241712]">
          <p className="text-xs text-[#7A5B4B] dark:text-[#C8AE9E]">
            Record le plus bas
          </p>
          <p className="mt-1 font-display text-2xl font-bold text-[#15803D] tabular-nums dark:text-[#4ADE80]">
            {cheapestTop10[0] ? formatPrix(cheapestTop10[0].prixMin) : '—'}
          </p>
        </div>

        <div className="rounded-3xl border border-[#ECDCC9] bg-white p-4 dark:border-[#3D2920] dark:bg-[#241712]">
          <p className="text-xs text-[#7A5B4B] dark:text-[#C8AE9E]">
            Enseignes comparées
          </p>
          <p className="mt-1 font-display text-2xl font-bold text-[#2E1A14] tabular-nums dark:text-[#FAF0E6]">
            {byEnseigne.length}
          </p>
        </div>

        <div className="rounded-3xl border border-[#ECDCC9] bg-white p-4 dark:border-[#3D2920] dark:bg-[#241712]">
          <p className="text-xs text-[#7A5B4B] dark:text-[#C8AE9E]">
            Total relevés
          </p>
          <p className="mt-1 font-display text-2xl font-bold text-[#D94E04] tabular-nums dark:text-[#FB923C]">
            {releves.length}
          </p>
        </div>
      </div>

      {/* Classement automatique des chasseurs de Pim's (sans compte) */}
      {contributors.length > 0 && (
        <section className="mt-6 rounded-3xl border border-[#ECDCC9] bg-white p-5 dark:border-[#3D2920] dark:bg-[#241712]">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-[#D94E04]" />
              <h2 className="font-display text-lg font-bold text-[#2E1A14] dark:text-[#FAF0E6]">
                Classement des contributeurs
              </h2>
            </div>
            <span className="text-xs font-medium text-[#7A5B4B] tabular-nums dark:text-[#C8AE9E]">
              {contributors.length} participant{contributors.length > 1 ? 's' : ''}
            </span>
          </div>

          <ol className="mt-4 divide-y divide-[#F2E6D8] dark:divide-[#36241C]">
            {contributors.map((person, idx) => {
              const rank = idx + 1;
              const isMe = person.clientId === currentClientId;
              return (
                <li
                  key={person.clientId}
                  className={`flex items-center justify-between gap-3 py-3 ${
                    isMe ? 'rounded-2xl bg-[#FFF6EC] px-3 -mx-3 dark:bg-[#2E1D15]' : ''
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold tabular-nums ${
                        rank === 1
                          ? 'bg-[#FFF0DF] text-[#D94E04] dark:bg-[#44210C] dark:text-[#FDBA74]'
                          : 'bg-[#F7EFE6] text-[#6B4E3F] dark:bg-[#312018] dark:text-[#C8AE9E]'
                      }`}
                    >
                      {rank === 1 ? <Crown className="h-4 w-4" /> : rank}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-bold text-[#2E1A14] dark:text-[#FAF0E6]">
                          {person.nom}
                        </p>
                        {isMe && (
                          <span className="shrink-0 rounded-lg bg-[#D94E04]/15 px-2 py-0.5 text-[11px] font-semibold text-[#D94E04] dark:bg-[#FB923C]/15 dark:text-[#FB923C]">
                            Ce téléphone
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-[#7A5B4B] tabular-nums dark:text-[#C8AE9E]">
                        {person.magasinsVisites} magasin
                        {person.magasinsVisites > 1 ? 's' : ''} · {person.bonsPlans} bon
                        {person.bonsPlans > 1 ? 's' : ''} plan
                        {person.bonsPlans > 1 ? 's' : ''}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    <p className="font-display text-lg font-bold text-[#D94E04] tabular-nums dark:text-[#FB923C]">
                      {person.nombreReleves}
                    </p>
                    <p className="text-[11px] text-[#8B6B5B] dark:text-[#B89D8D]">
                      relevé{person.nombreReleves > 1 ? 's' : ''}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {releves.length === 0 ? (
        <div className="mt-6 rounded-3xl border border-[#ECDCC9] bg-white p-8 text-center dark:border-[#3D2920] dark:bg-[#241712]">
          <p className="text-sm font-medium text-[#5A3E32] dark:text-[#DEC9BC]">
            Aucun relevé disponible pour établir un classement des magasins. Ajoutez votre premier prix !
          </p>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Top 10 moins chers / plus chers */}
          <section className="rounded-3xl border border-[#ECDCC9] bg-white p-5 lg:col-span-7 dark:border-[#3D2920] dark:bg-[#241712]">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2">
                <Trophy className="h-5 w-5 text-[#D94E04]" />
                <h2 className="font-display text-lg font-bold text-[#2E1A14] dark:text-[#FAF0E6]">
                  Top 10 des magasins
                </h2>
              </div>

              <div
                role="tablist"
                aria-label="Type de classement"
                className="inline-flex rounded-2xl bg-[#F7ECE0] p-1 dark:bg-[#1A110D]"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={rankingTab === 'cheapest'}
                  onClick={() => setRankingTab('cheapest')}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    rankingTab === 'cheapest'
                      ? 'bg-white text-[#15803D] shadow-xs dark:bg-[#2C1C15] dark:text-[#4ADE80]'
                      : 'text-[#6B4E3F] dark:text-[#C8AE9E]'
                  }`}
                >
                  <ArrowDownRight className="h-3.5 w-3.5" />
                  <span>Moins chers</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={rankingTab === 'expensive'}
                  onClick={() => setRankingTab('expensive')}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    rankingTab === 'expensive'
                      ? 'bg-white text-[#B91C1C] shadow-xs dark:bg-[#2C1C15] dark:text-[#F87171]'
                      : 'text-[#6B4E3F] dark:text-[#C8AE9E]'
                  }`}
                >
                  <ArrowUpRight className="h-3.5 w-3.5" />
                  <span>Plus chers</span>
                </button>
              </div>
            </div>

            <ol className="mt-4 divide-y divide-[#F2E6D8] dark:divide-[#36241C]">
              {activeList.map((store, idx) => {
                const rank = idx + 1;
                const displayPrice =
                  rankingTab === 'cheapest' ? store.prixMin : store.prixMoyen;
                const priceColor =
                  rankingTab === 'cheapest'
                    ? 'text-[#15803D] dark:text-[#4ADE80]'
                    : 'text-[#B91C1C] dark:text-[#F87171]';

                return (
                  <li key={store.key}>
                    <button
                      type="button"
                      onClick={() =>
                        onAddPriceInStore({
                          nomMagasin: store.nomMagasin,
                          enseigne: store.enseigne,
                          latitude: store.latitude,
                          longitude: store.longitude,
                          source: 'map',
                        })
                      }
                      className="flex min-h-[60px] w-full items-center justify-between gap-3 py-3 text-left transition-colors hover:bg-[#FFFBF6] dark:hover:bg-[#2B1C16]"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-bold tabular-nums ${
                            rank === 1
                              ? 'bg-[#FFF0DF] text-[#D94E04] dark:bg-[#44210C] dark:text-[#FDBA74]'
                              : 'bg-[#F7EFE6] text-[#6B4E3F] dark:bg-[#312018] dark:text-[#C8AE9E]'
                          }`}
                        >
                          {rank}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#2E1A14] dark:text-[#FAF0E6]">
                            {store.nomMagasin}
                          </p>
                          <p className="text-xs text-[#7A5B4B] dark:text-[#C8AE9E]">
                            {store.enseigne} · {store.nombreReleves} relevé
                            {store.nombreReleves > 1 ? 's' : ''} ·{' '}
                            {getPriceLevelLabel(store.priceLevel)}
                          </p>
                        </div>
                      </div>

                      <div className="shrink-0 text-right">
                        <p
                          className={`text-base font-bold tabular-nums ${priceColor}`}
                        >
                          {formatPrix(displayPrice)}
                        </p>
                        <p className="text-[11px] text-[#8B6B5B] dark:text-[#B89D8D]">
                          {rankingTab === 'cheapest' ? 'prix min.' : 'moyenne'}
                        </p>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ol>
          </section>

          {/* Prix moyen par enseigne */}
          <section className="rounded-3xl border border-[#ECDCC9] bg-white p-5 lg:col-span-5 dark:border-[#3D2920] dark:bg-[#241712]">
            <div className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-[#C81D4E]" />
              <h2 className="font-display text-lg font-bold text-[#2E1A14] dark:text-[#FAF0E6]">
                Prix moyen par enseigne
              </h2>
            </div>
            <p className="mt-1 text-xs text-[#7A5B4B] dark:text-[#C8AE9E]">
              Classé de l'enseigne la plus douce à la plus chère.
            </p>

            <div className="mt-4 space-y-4">
              {byEnseigne.map((ens) => {
                const widthPct = Math.max(
                  14,
                  Math.round((ens.prixMoyen / maxEnseigneAvg) * 100)
                );
                const barColor =
                  ens.prixMoyen <= globalAverage * 0.93
                    ? 'bg-[#15803D] dark:bg-[#22C55E]'
                    : ens.prixMoyen >= globalAverage * 1.07
                    ? 'bg-[#B91C1C] dark:bg-[#EF4444]'
                    : 'bg-[#E85D04] dark:bg-[#FB923C]';

                return (
                  <div key={ens.enseigne}>
                    <div className="flex items-baseline justify-between gap-2 text-sm">
                      <span className="truncate font-semibold text-[#2E1A14] dark:text-[#FAF0E6]">
                        {ens.enseigne}
                      </span>
                      <span className="shrink-0 font-bold text-[#2E1A14] tabular-nums dark:text-[#FAF0E6]">
                        {formatPrix(ens.prixMoyen)}
                      </span>
                    </div>
                    <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-[#F5EBDF] dark:bg-[#35231B]">
                      <div
                        className={`h-full rounded-full transition-all ${barColor}`}
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                    <p className="mt-1 text-[11px] text-[#7A5B4B] tabular-nums dark:text-[#C8AE9E]">
                      Min. {formatPrix(ens.prixMin)} · {ens.nombreMagasins}{' '}
                      magasin{ens.nombreMagasins > 1 ? 's' : ''} ·{' '}
                      {ens.nombreReleves} relevé{ens.nombreReleves > 1 ? 's' : ''}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};

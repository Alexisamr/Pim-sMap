import React, { useMemo, useState } from 'react';
import {
  Award,
  Check,
  Copy,
  Edit2,
  Moon,
  Smartphone,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import type { DeviceProfile, Releve } from '../types';
import {
  buildStoreKey,
  computeBadges,
  DEFAULT_FORMATS,
  ENSEIGNES_LIST,
  formatDateCourte,
  formatPrix,
  resolveAuthorName,
} from '../utils/pricing';
import { PWAInstallButton } from './PWAInstallButton';

interface ProfileProps {
  releves: Releve[];
  parfums: string[];
  devices: DeviceProfile[];
  clientId: string;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onUpdateReleve: (id: string, data: Partial<Omit<Releve, 'id'>>) => Promise<void>;
  onDeleteReleve: (id: string) => Promise<void>;
}

export const Profile: React.FC<ProfileProps> = ({
  releves,
  parfums,
  devices,
  clientId,
  darkMode,
  onToggleDarkMode,
  onUpdateReleve,
  onDeleteReleve,
}) => {
  const [scope, setScope] = useState<'mine' | 'all'>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editParfum, setEditParfum] = useState('');
  const [editPrix, setEditPrix] = useState('');
  const [editFormat, setEditFormat] = useState('');
  const [editMagasin, setEditMagasin] = useState('');
  const [editEnseigne, setEditEnseigne] = useState('');
  const [editNote, setEditNote] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<boolean>(false);

  const currentDeviceName = useMemo(() => {
    const found = devices.find((d) => d.id === clientId);
    const trimmed = found?.nom?.trim();
    return trimmed || null;
  }, [devices, clientId]);

  const handleCopyDeviceId = async () => {
    try {
      await navigator.clipboard.writeText(clientId);
      setCopiedId(true);
      window.setTimeout(() => setCopiedId(false), 2000);
    } catch {
      // Fallback silencieux si le presse-papier est restreint
    }
  };

  const myReleves = useMemo(
    () => releves.filter((r) => !r.clientId || r.clientId === clientId),
    [releves, clientId]
  );

  const visibleReleves = scope === 'mine' ? myReleves : releves;

  const uniqueStoresCount = useMemo(
    () =>
      new Set(myReleves.map((r) => buildStoreKey(r.nomMagasin, r.enseigne)))
        .size,
    [myReleves]
  );

  const badges = useMemo(() => computeBadges(myReleves), [myReleves]);
  const unlockedBadgesCount = badges.filter((b) => b.debloque).length;

  const startEditing = (rel: Releve) => {
    setEditingId(rel.id);
    setEditParfum(rel.parfum);
    setEditPrix(rel.prix.toFixed(2).replace('.', ','));
    setEditFormat(rel.format);
    setEditMagasin(rel.nomMagasin);
    setEditEnseigne(rel.enseigne);
    setEditNote(rel.note ?? '');
    setConfirmDeleteId(null);
  };

  const handleSaveEdit = async (id: string) => {
    const parsed = Number.parseFloat(editPrix.replace(',', '.'));
    if (!Number.isFinite(parsed) || parsed <= 0 || !editMagasin.trim()) {
      return;
    }
    await onUpdateReleve(id, {
      parfum: editParfum,
      prix: parsed,
      format: editFormat,
      nomMagasin: editMagasin.trim(),
      enseigne: editEnseigne,
      note: editNote.trim() || undefined,
    });
    setEditingId(null);
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-5 pb-28 md:px-8 md:pt-8 md:pb-12">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#2E1A14] sm:text-3xl dark:text-[#FAF0E6]">
          {currentDeviceName ? `Bonjour, ${currentDeviceName}` : 'Mon profil & Historique'}
        </h1>
        <p className="mt-1 text-sm text-[#6B4E3F] dark:text-[#C8AE9E]">
          {currentDeviceName
            ? 'Téléphone reconnu automatiquement sans compte ni connexion.'
            : 'Retrouvez vos découvertes, celles de la communauté et vos badges.'}
        </p>
      </div>

      {/* Compteurs clés */}
      <div className="mt-5 grid grid-cols-3 gap-3">
        <div className="rounded-3xl border border-[#ECDCC9] bg-white p-4 dark:border-[#3D2920] dark:bg-[#241712]">
          <p className="text-xs text-[#7A5B4B] dark:text-[#C8AE9E]">
            Mes relevés
          </p>
          <p className="mt-1 font-display text-2xl font-bold text-[#D94E04] tabular-nums dark:text-[#FB923C]">
            {myReleves.length}
          </p>
        </div>
        <div className="rounded-3xl border border-[#ECDCC9] bg-white p-4 dark:border-[#3D2920] dark:bg-[#241712]">
          <p className="text-xs text-[#7A5B4B] dark:text-[#C8AE9E]">
            Magasins visités
          </p>
          <p className="mt-1 font-display text-2xl font-bold text-[#2E1A14] tabular-nums dark:text-[#FAF0E6]">
            {uniqueStoresCount}
          </p>
        </div>
        <div className="rounded-3xl border border-[#ECDCC9] bg-white p-4 dark:border-[#3D2920] dark:bg-[#241712]">
          <p className="text-xs text-[#7A5B4B] dark:text-[#C8AE9E]">Badges</p>
          <p className="mt-1 font-display text-2xl font-bold text-[#C81D4E] tabular-nums dark:text-[#F472B6]">
            {unlockedBadgesCount}/{badges.length}
          </p>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Colonne gauche : Badges + Paramètres */}
        <div className="space-y-6 lg:col-span-5">
          {/* Badges ludiques */}
          <section className="rounded-3xl border border-[#ECDCC9] bg-white p-5 dark:border-[#3D2920] dark:bg-[#241712]">
            <div className="flex items-center gap-2">
              <Award className="h-5 w-5 text-[#D94E04]" />
              <h2 className="font-display text-lg font-bold text-[#2E1A14] dark:text-[#FAF0E6]">
                Mes badges
              </h2>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
              {badges.map((badge) => {
                const iconStyle = badge.debloque
                  ? badge.couleur === 'emerald'
                    ? 'bg-[#DCFCE7] text-[#15803D] dark:bg-[#143B24] dark:text-[#4ADE80]'
                    : badge.couleur === 'raspberry'
                    ? 'bg-[#FCE7EF] text-[#C81D4E] dark:bg-[#461527] dark:text-[#F472B6]'
                    : badge.couleur === 'chocolate'
                    ? 'bg-[#EFE3D8] text-[#4A2518] dark:bg-[#3B261D] dark:text-[#F3D8C7]'
                    : 'bg-[#FFF0E0] text-[#D94E04] dark:bg-[#44210C] dark:text-[#FDBA74]'
                  : 'bg-[#F5EFE8] text-[#A48878] dark:bg-[#2C1E18] dark:text-[#785E50]';

                return (
                  <div
                    key={badge.id}
                    className={`flex items-start gap-3 rounded-2xl border p-3 ${
                      badge.debloque
                        ? 'border-[#ECDCC9] bg-[#FFFDF9] dark:border-[#493227] dark:bg-[#2B1C16]'
                        : 'border-dashed border-[#E7D8C7] bg-[#FAF5EE]/60 opacity-75 dark:border-[#38261E] dark:bg-[#1C120E]'
                    }`}
                  >
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconStyle}`}
                    >
                      <Award className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="truncate text-sm font-bold text-[#2E1A14] dark:text-[#FAF0E6]">
                          {badge.titre}
                        </p>
                        <span className="shrink-0 text-[11px] font-semibold text-[#7A5B4B] tabular-nums dark:text-[#C8AE9E]">
                          {badge.debloque ? 'Débloqué' : badge.progression}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[#6B4E3F] dark:text-[#C8AE9E]">
                        {badge.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Paramètres & PWA */}
          <section className="space-y-4 rounded-3xl border border-[#ECDCC9] bg-white p-5 dark:border-[#3D2920] dark:bg-[#241712]">
            <h2 className="font-display text-lg font-bold text-[#2E1A14] dark:text-[#FAF0E6]">
              Paramètres
            </h2>

            {/* Mode clair / sombre */}
            <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#FFF9F0] px-4 py-3 dark:bg-[#1C120E]">
              <div className="flex items-center gap-3">
                {darkMode ? (
                  <Moon className="h-5 w-5 text-[#FDBA74]" />
                ) : (
                  <Sun className="h-5 w-5 text-[#D94E04]" />
                )}
                <div>
                  <p className="text-sm font-semibold text-[#2E1A14] dark:text-[#FAF0E6]">
                    Apparence
                  </p>
                  <p className="text-xs text-[#7A5B4B] dark:text-[#C8AE9E]">
                    {darkMode ? 'Mode sombre chocolat' : 'Mode clair crème'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={darkMode}
                aria-label="Activer le mode sombre"
                onClick={onToggleDarkMode}
                className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full transition-colors ${
                  darkMode ? 'bg-[#D94E04]' : 'bg-[#DFCBB5]'
                }`}
              >
                <span
                  className={`inline-block h-6 w-6 transform rounded-full bg-white shadow-xs transition-transform ${
                    darkMode ? 'translate-x-7' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {/* Identification de ce téléphone (sans compte) */}
            <div className="rounded-2xl bg-[#FFF9F0] p-4 dark:bg-[#1C120E]">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Smartphone className="h-5 w-5 shrink-0 text-[#D94E04] dark:text-[#FB923C]" />
                  <div>
                    <p className="text-sm font-semibold text-[#2E1A14] dark:text-[#FAF0E6]">
                      {currentDeviceName ? currentDeviceName : 'Appareil non associé'}
                    </p>
                    <p className="text-xs text-[#7A5B4B] dark:text-[#C8AE9E]">
                      {currentDeviceName
                        ? 'Nom synchronisé depuis Firestore'
                        : 'Associez cet ID dans Firestore (collection devices)'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopyDeviceId()}
                  aria-label="Copier l'identifiant de cet appareil"
                  className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl border border-[#E7D5C1] bg-white px-3 py-1.5 text-xs font-semibold text-[#4A2518] transition-colors hover:bg-[#FCEAD5] dark:border-[#493227] dark:bg-[#2A1B14] dark:text-[#FAF0E6] dark:hover:bg-[#3A251B]"
                >
                  {copiedId ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#15803D] dark:text-[#4ADE80]" />
                      <span>Copié</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copier l'ID</span>
                    </>
                  )}
                </button>
              </div>
              <p className="mt-2.5 truncate rounded-xl bg-white/80 px-3 py-2 font-mono text-xs text-[#5A3E32] select-all dark:bg-[#241712] dark:text-[#DEC9BC]">
                {clientId}
              </p>
            </div>

            {/* Installation PWA */}
            <PWAInstallButton variant="full" />

            {/* Mention légale discrète */}
            <p className="pt-1 text-center text-xs text-[#8B6B5B] dark:text-[#A98E7E]">
              Projet non officiel, Pim's est une marque de LU.
            </p>
          </section>
        </div>

        {/* Colonne droite : Historique modifiable des relevés */}
        <section className="rounded-3xl border border-[#ECDCC9] bg-white p-5 lg:col-span-7 dark:border-[#3D2920] dark:bg-[#241712]">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-lg font-bold text-[#2E1A14] dark:text-[#FAF0E6]">
                Historique des découvertes
              </h2>
              <p className="text-xs text-[#7A5B4B] tabular-nums dark:text-[#C8AE9E]">
                {visibleReleves.length} relevé
                {visibleReleves.length > 1 ? 's' : ''} affiché
                {visibleReleves.length > 1 ? 's' : ''}
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Filtrer l'historique"
              className="inline-flex rounded-2xl bg-[#F7ECE0] p-1 dark:bg-[#1A110D]"
            >
              <button
                type="button"
                role="tab"
                aria-selected={scope === 'all'}
                onClick={() => setScope('all')}
                className={`min-h-[38px] rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  scope === 'all'
                    ? 'bg-white text-[#2E1A14] shadow-xs dark:bg-[#2C1C15] dark:text-[#FAF0E6]'
                    : 'text-[#6B4E3F] dark:text-[#C8AE9E]'
                }`}
              >
                Communauté ({releves.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={scope === 'mine'}
                onClick={() => setScope('mine')}
                className={`min-h-[38px] rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  scope === 'mine'
                    ? 'bg-white text-[#D94E04] shadow-xs dark:bg-[#2C1C15] dark:text-[#FB923C]'
                    : 'text-[#6B4E3F] dark:text-[#C8AE9E]'
                }`}
              >
                Mes relevés ({myReleves.length})
              </button>
            </div>
          </div>

          {visibleReleves.length === 0 ? (
            <div className="mt-6 rounded-2xl bg-[#FFF9F0] p-6 text-center dark:bg-[#1C120E]">
              <p className="text-sm text-[#6B4E3F] dark:text-[#C8AE9E]">
                {scope === 'mine'
                  ? "Vous n'avez pas encore ajouté de relevé depuis ce téléphone."
                  : "Aucune découverte enregistrée pour le moment. Soyez le premier à relever un prix !"}
              </p>
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-[#F2E6D8] dark:divide-[#36241C]">
              {visibleReleves.map((rel) => {
                const isEditing = editingId === rel.id;
                const isConfirmingDelete = confirmDeleteId === rel.id;

                if (isEditing) {
                  return (
                    <li key={rel.id} className="space-y-3 py-4">
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        <div>
                          <label className="text-xs font-semibold text-[#5A3E32] dark:text-[#DEC9BC]">
                            Parfum
                          </label>
                          <select
                            value={editParfum}
                            onChange={(e) => setEditParfum(e.target.value)}
                            className="mt-1 min-h-[44px] w-full rounded-xl border border-[#DFCBB5] bg-[#FFFDF9] px-3 text-base md:text-sm text-[#2E1A14] dark:border-[#4B3429] dark:bg-[#1A110D] dark:text-[#FAF0E6]"
                          >
                            {Array.from(new Set([...parfums, rel.parfum])).map(
                              (p) => (
                                <option key={p} value={p}>
                                  {p}
                                </option>
                              )
                            )}
                          </select>
                        </div>
                        <div>
                          <label className="text-xs font-semibold text-[#5A3E32] dark:text-[#DEC9BC]">
                            Prix (€)
                          </label>
                          <input
                            type="text"
                            inputMode="decimal"
                            value={editPrix}
                            onChange={(e) =>
                              setEditPrix(e.target.value.replace(/[^0-9.,]/g, ''))
                            }
                            className="mt-1 min-h-[44px] w-full rounded-xl border border-[#DFCBB5] bg-[#FFFDF9] px-3 text-base md:text-sm font-bold tabular-nums text-[#2E1A14] dark:border-[#4B3429] dark:bg-[#1A110D] dark:text-[#FAF0E6]"
                          />
                        </div>
                        <div>
                          <label className="text-xs font-semibold text-[#5A3E32] dark:text-[#DEC9BC]">
                            Magasin
                          </label>
                          <input
                            type="text"
                            value={editMagasin}
                            onChange={(e) => setEditMagasin(e.target.value)}
                            className="mt-1 min-h-[44px] w-full rounded-xl border border-[#DFCBB5] bg-[#FFFDF9] px-3 text-base md:text-sm text-[#2E1A14] dark:border-[#4B3429] dark:bg-[#1A110D] dark:text-[#FAF0E6]"
                          />
                        </div>
                        <div>
                          <label className="text-xs font-semibold text-[#5A3E32] dark:text-[#DEC9BC]">
                            Enseigne
                          </label>
                          <select
                            value={editEnseigne}
                            onChange={(e) => setEditEnseigne(e.target.value)}
                            className="mt-1 min-h-[44px] w-full rounded-xl border border-[#DFCBB5] bg-[#FFFDF9] px-3 text-base md:text-sm text-[#2E1A14] dark:border-[#4B3429] dark:bg-[#1A110D] dark:text-[#FAF0E6]"
                          >
                            {ENSEIGNES_LIST.map((ens) => (
                              <option key={ens} value={ens}>
                                {ens}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="text-xs font-semibold text-[#5A3E32] dark:text-[#DEC9BC]">
                            Format
                          </label>
                          <select
                            value={editFormat}
                            onChange={(e) => setEditFormat(e.target.value)}
                            className="mt-1 min-h-[44px] w-full rounded-xl border border-[#DFCBB5] bg-[#FFFDF9] px-3 text-base md:text-sm text-[#2E1A14] dark:border-[#4B3429] dark:bg-[#1A110D] dark:text-[#FAF0E6]"
                          >
                            {Array.from(
                              new Set([...DEFAULT_FORMATS, rel.format])
                            ).map((fmt) => (
                              <option key={fmt} value={fmt}>
                                {fmt}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="text-xs font-semibold text-[#5A3E32] dark:text-[#DEC9BC]">
                            Note
                          </label>
                          <input
                            type="text"
                            value={editNote}
                            onChange={(e) => setEditNote(e.target.value)}
                            className="mt-1 min-h-[44px] w-full rounded-xl border border-[#DFCBB5] bg-[#FFFDF9] px-3 text-base md:text-sm text-[#2E1A14] dark:border-[#4B3429] dark:bg-[#1A110D] dark:text-[#FAF0E6]"
                          />
                        </div>
                      </div>
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#E7D5C1] px-3.5 py-2 text-xs font-semibold text-[#5A3E32] dark:border-[#493227] dark:text-[#DEC9BC]"
                        >
                          <X className="h-3.5 w-3.5" />
                          <span>Annuler</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleSaveEdit(rel.id)}
                          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#D94E04] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B84102]"
                        >
                          <Check className="h-3.5 w-3.5" />
                          <span>Enregistrer</span>
                        </button>
                      </div>
                    </li>
                  );
                }

                return (
                  <li
                    key={rel.id}
                    className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <div className="flex items-baseline gap-2">
                        <p className="truncate text-sm font-bold text-[#2E1A14] dark:text-[#FAF0E6]">
                          {rel.parfum}
                        </p>
                        <span className="shrink-0 text-sm font-bold text-[#D94E04] tabular-nums dark:text-[#FB923C]">
                          {formatPrix(rel.prix)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[#7A5B4B] dark:text-[#C8AE9E]">
                        {rel.nomMagasin} ({rel.enseigne}) · {rel.format} ·{' '}
                        {formatDateCourte(rel.date)}
                        {(() => {
                          const author = resolveAuthorName(rel.clientId, devices);
                          return author.isNamed ? ` · par ${author.nom}` : '';
                        })()}
                      </p>
                      {rel.note && (
                        <p className="mt-0.5 text-xs italic text-[#6B4E3F] dark:text-[#D4B8A8]">
                          « {rel.note} »
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5 self-end sm:self-center">
                      {isConfirmingDelete ? (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              void onDeleteReleve(rel.id);
                              setConfirmDeleteId(null);
                            }}
                            className="min-h-[40px] rounded-xl bg-[#B91C1C] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#991B1B]"
                          >
                            Confirmer
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="min-h-[40px] rounded-xl border border-[#E7D5C1] px-3 py-1.5 text-xs font-semibold text-[#5A3E32] dark:border-[#493227] dark:text-[#DEC9BC]"
                          >
                            Annuler
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => startEditing(rel)}
                            aria-label={`Modifier le relevé ${rel.parfum} chez ${rel.nomMagasin}`}
                            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[#6B4E3F] transition-colors hover:bg-[#FFF2E4] hover:text-[#D94E04] dark:text-[#C8AE9E] dark:hover:bg-[#35231B]"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(rel.id)}
                            aria-label={`Supprimer le relevé ${rel.parfum} chez ${rel.nomMagasin}`}
                            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[#6B4E3F] transition-colors hover:bg-[#FEF2F2] hover:text-[#B91C1C] dark:text-[#C8AE9E] dark:hover:bg-[#3A1616] dark:hover:text-[#FCA5A5]"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};

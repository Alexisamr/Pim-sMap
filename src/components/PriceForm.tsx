import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CheckCircle2,
  Loader2,
  Map as MapIcon,
  PlusCircle,
  Sparkles,
  Tag,
} from 'lucide-react';
import type {
  GeoPosition,
  NouveauReleve,
  Releve,
  SelectedStoreDraft,
} from '../types';
import {
  DEFAULT_FORMATS,
  evaluateGoodDeal,
  formatPrix,
  getParfumAccent,
  groupRelevesByStore,
} from '../utils/pricing';
import { StorePicker } from './StorePicker';
import { BiscuitLogo } from './BiscuitLogo';

interface PriceFormProps {
  releves: Releve[];
  parfums: string[];
  initialStore: SelectedStoreDraft | null;
  initialParfum: string | null;
  userPosition: GeoPosition | null;
  onPositionResolved: (pos: GeoPosition) => void;
  onSaveReleve: (releve: NouveauReleve) => Promise<void>;
  onGoToMap: () => void;
  onDirtyChange?: (dirty: boolean) => void;
}

const QUICK_NOTES = [
  'En promo',
  'Rupture de stock',
  'Tête de gondole',
  'Lot avantageux',
];

export const PriceForm: React.FC<PriceFormProps> = ({
  releves,
  parfums,
  initialStore,
  initialParfum,
  userPosition,
  onPositionResolved,
  onSaveReleve,
  onGoToMap,
  onDirtyChange,
}) => {
  const [selectedStore, setSelectedStore] = useState<SelectedStoreDraft | null>(
    initialStore
  );
  const [parfum, setParfum] = useState<string>(
    initialParfum && parfums.includes(initialParfum)
      ? initialParfum
      : parfums[0] ?? "Pim's Orange"
  );
  const [prixInput, setPrixInput] = useState<string>('');
  const [format, setFormat] = useState<string>(DEFAULT_FORMATS[0]);
  const [note, setNote] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [savedBanner, setSavedBanner] = useState<{
    parfum: string;
    prix: number;
    magasin: string;
    isBonPlan: boolean;
  } | null>(null);
  const [sessionCount, setSessionCount] = useState<number>(0);

  React.useEffect(() => {
    const dirty = Boolean(prixInput.trim() || note.trim());
    onDirtyChange?.(dirty);
    return () => {
      onDirtyChange?.(false);
    };
  }, [prixInput, note, onDirtyChange]);

  const knownStores = useMemo(
    () =>
      groupRelevesByStore(releves).map((s) => ({
        nomMagasin: s.nomMagasin,
        enseigne: s.enseigne,
        latitude: s.latitude,
        longitude: s.longitude,
      })),
    [releves]
  );

  // Convertit la saisie numérique (virgule ou point) en nombre
  const parsedPrix = useMemo(() => {
    const normalized = prixInput.replace(',', '.').trim();
    if (!normalized) return NaN;
    return Number.parseFloat(normalized);
  }, [prixInput]);

  // Alerte temps réel « Bon plan » si le prix est inférieur à la moyenne
  const dealEvaluation = useMemo(
    () => evaluateGoodDeal(parsedPrix, releves, parfum),
    [parsedPrix, releves, parfum]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setFormError(null);

    if (!selectedStore || !selectedStore.nomMagasin.trim()) {
      setFormError(
        'Sélectionnez ou saisissez d’abord votre magasin ci-dessus.'
      );
      return;
    }

    if (!Number.isFinite(parsedPrix) || parsedPrix <= 0 || parsedPrix > 50) {
      setFormError('Indiquez un prix valide en euros (ex. 1,79).');
      return;
    }

    const wasGoodDeal = dealEvaluation.isBonPlan;
    setIsSubmitting(true);

    try {
      await onSaveReleve({
        parfum,
        prix: parsedPrix,
        format,
        nomMagasin: selectedStore.nomMagasin,
        enseigne: selectedStore.enseigne,
        latitude: selectedStore.latitude,
        longitude: selectedStore.longitude,
        note: note.trim() || undefined,
      });

      setSavedBanner({
        parfum,
        prix: parsedPrix,
        magasin: selectedStore.nomMagasin,
        isBonPlan: wasGoodDeal,
      });
      setSessionCount((c) => c + 1);

      // Prépare automatiquement l'ajout d'un autre Pim's dans le même magasin (mode rafale)
      setPrixInput('');
      setNote('');
      const currentIndex = parfums.indexOf(parfum);
      if (currentIndex >= 0 && parfums.length > 1) {
        setParfum(parfums[(currentIndex + 1) % parfums.length]);
      }
    } catch {
      setFormError(
        "Impossible d'enregistrer le prix en ligne pour le moment. Vérifiez votre connexion."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pt-5 pb-28 md:px-8 md:pt-8 md:pb-12">
      <div className="mb-6 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#2E1A14] sm:text-3xl dark:text-[#FAF0E6]">
            Ajouter un prix
          </h1>
          <p className="mt-1 text-sm text-[#6B4E3F] dark:text-[#C8AE9E]">
            Partagez votre découverte en direct avec toute la communauté Pim'sMap.
          </p>
        </div>

        {sessionCount > 0 && (
          <div className="mt-2 flex items-center gap-3 sm:mt-0">
            <span className="text-xs font-semibold text-[#15803D] tabular-nums dark:text-[#4ADE80]">
              {sessionCount} relevé{sessionCount > 1 ? 's' : ''} ajouté
              {sessionCount > 1 ? 's' : ''} ici
            </span>
            <button
              type="button"
              onClick={onGoToMap}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E7D5C1] bg-white px-3 py-1.5 text-xs font-semibold text-[#4A2518] hover:bg-[#FFF2E4] dark:border-[#493227] dark:bg-[#2A1B14] dark:text-[#FAF0E6] dark:hover:bg-[#3A251B]"
            >
              <MapIcon className="h-3.5 w-3.5 text-[#D94E04]" />
              <span>Voir sur la carte</span>
            </button>
          </div>
        )}
      </div>

      {/* Confirmation visuelle animée après enregistrement */}
      <AnimatePresence>
        {savedBanner && (
          <motion.div
            key={`${savedBanner.parfum}-${savedBanner.prix}-${sessionCount}`}
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25 }}
            role="status"
            className="mb-5 flex items-center gap-3.5 rounded-3xl border border-[#BBF7D0] bg-[#F0FDF4] p-4 shadow-xs dark:border-[#166534] dark:bg-[#102A1B]"
          >
            <div className="shrink-0">
              <BiscuitLogo className="h-11 w-11" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-sm font-bold text-[#15803D] dark:text-[#4ADE80]">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>
                  Prix publié en direct !{' '}
                  {savedBanner.isBonPlan
                    ? 'Super bon plan repéré.'
                    : 'Merci pour la communauté.'}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-[#166534] dark:text-[#BBF7D0]">
                {savedBanner.parfum} à{' '}
                <strong className="tabular-nums">
                  {formatPrix(savedBanner.prix)}
                </strong>{' '}
                chez {savedBanner.magasin}. Visible immédiatement sur tous les téléphones.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Colonne gauche : détection / choix du magasin */}
        <div className="lg:col-span-5">
          <StorePicker
            selectedStore={selectedStore}
            onSelectStore={(store) => {
              setSelectedStore(store);
              setSessionCount(0);
              setSavedBanner(null);
            }}
            knownStores={knownStores}
            userPosition={userPosition}
            onPositionResolved={onPositionResolved}
          />
        </div>

        {/* Colonne droite : formulaire produit & prix */}
        <form
          onSubmit={(e) => void handleSubmit(e)}
          noValidate
          className="space-y-5 rounded-3xl border border-[#ECDCC9] bg-white p-5 shadow-xs sm:p-6 lg:col-span-7 dark:border-[#3D2920] dark:bg-[#241712]"
        >
          {/* Choix du parfum */}
          <div>
            <span className="block text-xs font-semibold text-[#4A2518] dark:text-[#EAD8CC]">
              Parfum du Pim's
            </span>
            <div
              role="radiogroup"
              aria-label="Parfum du Pim's"
              className="mt-2 grid grid-cols-2 gap-2"
            >
              {parfums.map((item) => {
                const active = parfum === item;
                const accent = getParfumAccent(item);
                const isPoire = item.toLowerCase().includes('poire');
                return (
                  <button
                    key={item}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setParfum(item)}
                    className={`flex min-h-[48px] items-center gap-2.5 rounded-2xl border px-3.5 py-2.5 text-left text-sm font-semibold transition-all ${
                      active
                        ? isPoire
                          ? 'border-[#CA8A04] bg-[#FEF9C3] text-[#713F12] shadow-xs dark:border-[#FACC15] dark:bg-[#42320B] dark:text-[#FEF08A]'
                          : 'border-[#D94E04] bg-[#FFF2E4] text-[#2E1A14] shadow-xs dark:border-[#FB923C] dark:bg-[#3D2215] dark:text-[#FAF0E6]'
                        : 'border-[#EFE2D2] bg-[#FFFBF6] text-[#5A3E32] hover:bg-[#FAF0E3] dark:border-[#3A271E] dark:bg-[#1C120E] dark:text-[#D5BEB0] dark:hover:bg-[#2A1C16]'
                    }`}
                  >
                    <span
                      className="h-3.5 w-3.5 shrink-0 rounded-full ring-1 ring-black/10"
                      style={{ backgroundColor: accent.dot }}
                      aria-hidden="true"
                    />
                    <span className="truncate">{item}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Saisie du prix (clavier numérique) + format */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="pims-price-input"
                className="block text-xs font-semibold text-[#4A2518] dark:text-[#EAD8CC]"
              >
                Prix observé (en €)
              </label>
              <div className="relative mt-1.5">
                <input
                  id="pims-price-input"
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="1,79"
                  value={prixInput}
                  onChange={(e) => {
                    const v = e.target.value.replace(/[^0-9.,]/g, '');
                    setPrixInput(v);
                    if (formError) setFormError(null);
                  }}
                  className="min-h-[54px] w-full rounded-2xl border border-[#DFCBB5] bg-[#FFFDF9] pr-12 pl-4 text-2xl font-bold text-[#2E1A14] tabular-nums placeholder:text-[#C0A696] focus:border-[#D94E04] focus:outline-none focus:ring-2 focus:ring-[#D94E04]/25 dark:border-[#4B3429] dark:bg-[#1A110D] dark:text-[#FAF0E6]"
                />
                <span className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-lg font-bold text-[#7A5B4B] dark:text-[#C8AE9E]">
                  €
                </span>
              </div>
            </div>

            <div>
              <label
                htmlFor="pims-format-select"
                className="block text-xs font-semibold text-[#4A2518] dark:text-[#EAD8CC]"
              >
                Format / poids
              </label>
              <select
                id="pims-format-select"
                value={format}
                onChange={(e) => setFormat(e.target.value)}
                className="mt-1.5 min-h-[54px] w-full rounded-2xl border border-[#DFCBB5] bg-[#FFFDF9] px-3.5 text-base md:text-sm font-semibold text-[#2E1A14] focus:border-[#D94E04] focus:outline-none focus:ring-2 focus:ring-[#D94E04]/25 dark:border-[#4B3429] dark:bg-[#1A110D] dark:text-[#FAF0E6]"
              >
                {DEFAULT_FORMATS.map((fmt) => (
                  <option key={fmt} value={fmt}>
                    {fmt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Alerte « Bon plan » en temps réel */}
          {dealEvaluation.isBonPlan && dealEvaluation.referenceAverage !== null && (
            <div
              role="status"
              className="flex items-center gap-3 rounded-2xl border border-[#86EFAC] bg-[#F0FDF4] px-4 py-3 text-sm text-[#14532D] dark:border-[#166534] dark:bg-[#102A1B] dark:text-[#BBF7D0]"
            >
              <Sparkles className="h-5 w-5 shrink-0 text-[#15803D] dark:text-[#4ADE80]" />
              <div>
                <p className="font-bold">
                  Bon plan ! -{dealEvaluation.savingsPercent}% sous la{' '}
                  {dealEvaluation.scopeLabel}
                </p>
                <p className="text-xs tabular-nums">
                  Économie estimée de {formatPrix(dealEvaluation.savingsEuros)}{' '}
                  (moyenne actuelle : {formatPrix(dealEvaluation.referenceAverage)})
                </p>
              </div>
            </div>
          )}

          {/* Note optionnelle + raccourcis */}
          <div>
            <label
              htmlFor="pims-note-input"
              className="block text-xs font-semibold text-[#4A2518] dark:text-[#EAD8CC]"
            >
              Note optionnelle (promo, rupture...)
            </label>
            <input
              id="pims-note-input"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ex. En promo -20%, dernière boîte en rayon..."
              className="mt-1.5 min-h-[46px] w-full rounded-2xl border border-[#DFCBB5] bg-[#FFFDF9] px-3.5 text-base md:text-sm text-[#2E1A14] placeholder:text-[#A48878] focus:border-[#D94E04] focus:outline-none focus:ring-2 focus:ring-[#D94E04]/20 dark:border-[#4B3429] dark:bg-[#1A110D] dark:text-[#FAF0E6]"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {QUICK_NOTES.map((quick) => (
                <button
                  key={quick}
                  type="button"
                  onClick={() => setNote(quick)}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-[#ECE0D1] bg-[#FFF9F0] px-2.5 py-1 text-xs font-medium text-[#5A3E32] hover:bg-[#FCEAD5] dark:border-[#3E2A21] dark:bg-[#2C1C15] dark:text-[#D5BEB0] dark:hover:bg-[#3A261D]"
                >
                  <Tag className="h-3 w-3 text-[#C81D4E]" />
                  <span>{quick}</span>
                </button>
              ))}
            </div>
          </div>

          {formError && (
            <p
              role="alert"
              className="rounded-2xl bg-[#FEF2F2] px-4 py-3 text-xs font-semibold text-[#B91C1C] dark:bg-[#3A1616] dark:text-[#FCA5A5]"
            >
              {formError}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-[#D94E04] px-6 py-3.5 text-base font-bold text-white shadow-md shadow-[#D94E04]/25 transition-transform hover:bg-[#B84102] active:scale-[0.98] disabled:opacity-70"
          >
            {isSubmitting ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <PlusCircle className="h-5 w-5" />
            )}
            <span>
              {isSubmitting ? 'Publication en cours...' : 'Enregistrer ce prix'}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
};

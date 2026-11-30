# Security Specification — Pim'sMap Firestore Rules

## 1. Data Invariants
- Every document in `/releves/{releveId}` must have a valid alphanumeric/hyphen/underscore `releveId` (`<= 128` chars) matching `data.id`.
- Every `Releve` must contain strictly the allowed keys (`id`, `parfum`, `prix`, `format`, `nomMagasin`, `enseigne`, `latitude`, `longitude`, `date`, `clientId`, and optional `note`).
- `prix` must be a number strictly greater than `0` and `<= 100`.
- `latitude` must be between `-90` and `90`; `longitude` must be between `-180` and `180`.
- All strings have explicit `.size()` upper bounds (`parfum <= 80`, `format <= 60`, `nomMagasin <= 120`, `enseigne <= 60`, `note <= 240`, `date <= 40`, `clientId <= 128`).
- On update of `/releves/{releveId}`, `id`, `clientId`, `latitude`, `longitude`, and `date` remain immutable (`affectedKeys().hasOnly(['parfum', 'prix', 'format', 'nomMagasin', 'enseigne', 'note'])`).
- Every document in `/parfums/{parfumId}` must strictly match `Parfum` schema with valid `id` and `nom <= 80`.

## 2. Adversarial Payloads ("Dirty Dozen")
1. **Shadow field on create**: `{ ..., isAdmin: true }` -> Rejected by `hasOnly(...)`.
2. **Oversized document ID**: `/releves/${'a'.repeat(300)}` -> Rejected by `isValidId(releveId)`.
3. **Invalid ID characters**: `/releves/bad$id` -> Rejected by regex `^[a-zA-Z0-9_\-]+$`.
4. **Negative or zero price**: `{ ..., prix: -1.5 }` -> Rejected by `prix > 0`.
5. **Absurd price injection**: `{ ..., prix: 99999 }` -> Rejected by `prix <= 100`.
6. **Out-of-bounds coordinates**: `{ ..., latitude: 200 }` -> Rejected by `latitude >= -90 && latitude <= 90`.
7. **1MB string DoS in nomMagasin**: `{ ..., nomMagasin: 'x'.repeat(5000) }` -> Rejected by `nomMagasin.size() <= 120`.
8. **1MB string DoS in note**: `{ ..., note: 'x'.repeat(2000) }` -> Rejected by `note.size() <= 240`.
9. **Wrong type for prix**: `{ ..., prix: "1.50" }` -> Rejected by `prix is number`.
10. **Immutable clientId hijack on update**: `{ clientId: "other-device" }` -> Rejected by `affectedKeys().hasOnly(...)` and `incoming().clientId == existing().clientId`.
11. **Missing required field on create**: `{ parfum: "Pim's Orange" }` -> Rejected by `hasAll(...)`.
12. **Arbitrary unknown collection write**: `/admin/secret` -> Rejected by global default-deny catch-all.

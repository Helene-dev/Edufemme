# EduGirl IA – Guide de déploiement

## Fichiers du projet
```
edugirl/
├── index.html   → Structure complète de la plateforme
├── style.css    → Design (Violet profond, Rose, Bleu tech)
├── app.js       → Logique complète (Test, IA OpenAI, Auth Supabase, Dashboard)
├── images/      → À créer pour les photos des femmes inspirantes
└── README.md
```

---

## Étape 1 – Créer un projet Supabase (authentification)

1. Aller sur [supabase.com](https://supabase.com) → **New Project**
2. Dans **Settings > API**, copier :
   - **Project URL** (ex : `https://abcdef.supabase.co`)
   - **anon public key** (commence par `eyJ...`)
3. Dans `app.js`, remplacer :
   ```js
   const SUPABASE_URL = 'https://abcdef.supabase.co';
   const SUPABASE_ANON_KEY = 'eyJhbGci...';
   ```

### Table à créer dans Supabase (SQL Editor) :
```sql
create table user_profiles (
  id uuid default gen_random_uuid() primary key,
  email text unique not null,
  profile_name text,
  answers jsonb,
  ai_data jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
alter table user_profiles enable row level security;
create policy "Accès personnel uniquement" on user_profiles
  for all using (auth.email() = email);
```

---

## Étape 2 – Configurer OpenAI GPT (IA générative)

1. Créer un compte sur [platform.openai.com](https://platform.openai.com)
2. Aller dans **API Keys** → **Create new secret key**
3. Dans `app.js`, remplacer :
   ```js
   const OPENAI_API_KEY = 'sk-proj-...';
   ```

Modèles recommandés :
- `gpt-4o` → qualité maximale
- `gpt-4o-mini` → très bon rapport qualité/prix (recommandé pour démarrer)

---

## Étape 3 – Ajouter les photos des femmes inspirantes

Dans `app.js`, tableau `femmesInspirantes`, remplacer `photo: null` :
```js
{ nom: "Fatoumata Kouyaté", photo: "images/fatoumata.jpg", ... }
```
Taille recommandée : **400×400px**, format JPG ou WebP.

---

## Mode démo (sans configuration)
Sans aucune clé, tout fonctionne en mode démo :
- Auth simulée via localStorage
- Profils prédéfinis (sans appel IA)
- Toutes les sections interactives

---

## Structure des 6 profils
| Profil | Métiers d'avenir |
|--------|-----------------|
| Stratège Visionnaire | Ingénieure IA, CTO, Data Scientist |
| Innovatrice Créative | UX Designer, Directrice Artistique |
| Analyste Rigoureuse | Data Analyst, Chercheuse |
| Leader Empathique | Coach Leadership, Entrepreneuse Sociale |
| Exploratrice Scientifique | Biotech, Médecin, GreenTech |
| Bâtisseuse Engagée | Startup, Chef de Projet Digital |

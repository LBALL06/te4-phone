# Les sources du TE4 Phone

- `src/` : le téléphone (CSS, HTML, JavaScript), le même code que la démo Claude.
- `prod/` : ce qui le branche sur Supabase (`sbshim.js`), la connexion et les réglages (`prod_after.js`, `prod.css`), et `build_prod.py`.
- `donnees/` : les données fixes (`data.json`) et les scripts qui les fabriquent.

Reconstruire la page : `python3 source/prod/build_prod.py` (depuis la racine du dépôt) → `index.html`.

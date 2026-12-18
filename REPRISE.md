# Dossier de reprise

État au 18 décembre 2026. Cette branche, `reprise`, contient le site tel qu'il est en ligne, plus les fichiers de travail qui ne sont pas sur `main`. **Ne pas la fusionner dans `main`** : GitHub Pages publie tout ce qui s'y trouve.

## Reprendre sur un autre PC

Il faut Git, Python et Microsoft Edge (pour le CV).

```powershell
git clone https://github.com/Nathdbv/portfolio-BUT2.git
cd portfolio-BUT2
git switch reprise
python -m http.server 8080 --bind 127.0.0.1
```

Le site est alors sur http://localhost:8080.

Pour modifier le site, partir de `main` :

```powershell
git switch main
git pull
git switch -c feat/ma-modification
```

Ensuite : commit, push, PR vers `main`, merge. Le site se met à jour une à deux minutes après.

## Où en est le site

- En ligne : https://nathdbv.github.io/portfolio-BUT2/ (PR 1 à 4 fusionnées, rien en attente).
- Sept projets, chacun en français et en anglais : Memory Layer, NoFlyer, Portail Courtier, Annuaire Symfony, Case 404, Code Game Jam, E-commerce.
- Le CV en ligne est à jour et tient sur une page.

## Où se trouve quoi

| Élément | Emplacement |
| --- | --- |
| Pages françaises / anglaises | racine / `en/` |
| Styles communs | `orbites-base.css`, `orbites.css` |
| Pages projets | `orbites-projets.css`, `orbites-projets.js` |
| Liste des projets | `work.html`, `orbites-index.css`, `projets-index.js` |
| Compétences | `competences.html`, `orbites-horizon.css`, `horizon.js` |
| Apprentissage | `apprentissage.html`, `orbites-apprentissage.css` |
| À propos | `about.html`, `orbites-profil.css`, `eclipse-profil.js` |
| Décors animés | `comete.js`, `nebuleuse.js`, `horizon.js`, `eclipse-profil.js` |
| Source du CV (branche `reprise` seulement) | `Ressources/CV/source/` |
| Rendu Blender et essais d'éclipse, inutilisés (idem) | `Images/blender/`, `Images/orbites/eclipse.jpg`, `flux.jpg` |

## Habitudes à garder

- Toute modification d'une page se fait aussi dans sa version anglaise.
- Après un changement de CSS ou de JS, augmenter le `?v=` du fichier dans toutes les pages qui l'appellent. Sinon les visiteurs gardent l'ancienne version.
- Les captures restent droites, entières et sans décor derrière.
- Pour ajouter un projet : créer les deux pages, l'ajouter dans les deux `work.html`, puis mettre à jour les numéros « 0X / 07 », le nombre de projets, les liens « Projet suivant » et le README.
- Vérifier sur téléphone (375 px de large) avant de publier.

## Modifier le CV

Sur la branche `reprise`, modifier `Ressources/CV/source/cv.html`, puis :

```powershell
powershell -ExecutionPolicy Bypass -File Ressources\CV\source\generer-cv.ps1
```

Le script remplace `Ressources/CV/CV_Nathan_Dabonneville.pdf`. Vérifier qu'il tient toujours sur une page. Pour le publier, ne reprendre que le PDF :

```powershell
git add Ressources/CV
git commit -m "CV : mise a jour"
git switch main
git pull
git switch -c feat/cv
git restore --source reprise Ressources/CV/CV_Nathan_Dabonneville.pdf
```

## Ce qu'il ne faut pas publier

- **AMDM :** pas de code, de règles d'accès, de schémas, d'adresses internes ni de noms de collègues. Le rapport de stage est confidentiel. Pour l'alternance, écrire « espace dédié aux sociétaires ».
- **NoFlyer :** ne pas nommer l'hôtel pilote, ni donner de détails sur l'hébergement.
- **Annuaire :** pas de données personnelles d'autres étudiants, pas de fichier `.env` ni d'identifiants.

## Ce qu'il reste à faire

Sur le site :

- [ ] Bilan du S5, à la fin du semestre.
- [ ] Capture « avant » du Portail Courtier, facultative. Elle n'est pas dans le rapport. Masquer les données avant de l'ajouter.
- [ ] Capture du nouvel accueil en meilleure définition, si l'originale est retrouvée (932 px de large aujourd'hui).
- [ ] Photo du CV plus grande, si possible (200 × 200 px aujourd'hui).

Pour la consigne :

- [ ] Profil GitHub : nom, bio et présentation.
- [ ] LinkedIn à jour.
- [ ] Relecture par un camarade, à noter dans la fiche PPP.

## Reprendre avec un assistant

La conversation ne suit pas d'un PC à l'autre. Pour repartir, ouvrir le dossier et écrire :

> Lis REPRISE.md sur la branche `reprise`, puis continue le portfolio.

# Portfolio de Nathan Dabonneville

Mon portfolio d'étudiant en BUT3 Informatique (parcours IAMSI, IUT Montpellier-Sète), en alternance à l'AMDM.

**En ligne : [nathdbv.github.io/portfolio-BUT2](https://nathdbv.github.io/portfolio-BUT2/)** (en français et en anglais)

![Aperçu du portfolio](Images/partage.jpg)

## Projets présentés

| Projet | Type | Année |
| --- | --- | --- |
| [Memory Layer](https://nathdbv.github.io/portfolio-BUT2/project-memory-layer.html) | Jeu vidéo, 2ᵉ sur 24 équipes à la Crazy Game Jam | 2026 |
| [NoFlyer](https://nathdbv.github.io/portfolio-BUT2/project-noflyer.html) | Livret d'accueil numérique, projet personnel | 2026 |
| [Portail Courtier](https://nathdbv.github.io/portfolio-BUT2/project-portail-courtier.html) | Refonte d'un portail professionnel, stage à l'AMDM | 2026 |
| [Annuaire Symfony](https://nathdbv.github.io/portfolio-BUT2/project-annuaire-symfony.html) | Application web, BUT3 | 2026 |
| [Case 404](https://nathdbv.github.io/portfolio-BUT2/project-ctf-case-404.html) | Plateforme de cybersécurité, SAÉ 3.01 | 2025 |
| [Code Game Jam](https://nathdbv.github.io/portfolio-BUT2/project-code-game-jam.html) | Jeu vidéo, 2ᵉ à Montpellier | 2025 |
| [E-commerce](https://nathdbv.github.io/portfolio-BUT2/project-ecommerce-php.html) | Site marchand en PHP et SQL, BUT2 | 2025 |

## Technique

Le site est en HTML, CSS et JavaScript, sans framework ni étape de compilation. Les décors animés (comète, éclipse, nébuleuse) sont des shaders WebGL. GitHub Pages publie la branche `main`.

- Les pages françaises sont à la racine, les pages anglaises dans `en/`.
- Les styles et scripts sont dans les fichiers `orbites-*`, les images dans `Images/`.
- `orbites-sillage.css` et `orbites-sillage.js` sont communs à toutes les pages : titres qui s’allument, traînée d’étoiles sous la souris, apparition du contenu au défilement et retour en haut. `orbites-envol.js`, chargé dans `<head>`, anime les changements de page (l’image et le titre voyagent d’une page à l’autre, sans les transitions de page du navigateur, qui figeaient l’écran à l’arrivée) et prépare la page suivante au survol d’un lien. `404.html` est la page des liens perdus.
- Mon CV est dans `Ressources/CV/`.

Pour le lancer en local :

```
python -m http.server 8080
```

Puis ouvrir http://localhost:8080.

J'ai utilisé des assistants d'IA pour le design, le code et la rédaction du site.

## Contact

[LinkedIn](https://www.linkedin.com/in/nathan-dabonneville-9a5585347/) · [nathandabonneville.pro@gmail.com](mailto:nathandabonneville.pro@gmail.com)

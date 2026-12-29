# Turbo League — build 0.3

Prototype de football automobile 3D pour navigateur PC.

## Démarrer
- Node.js 18+
- `npm install`
- `npm start`
- Ouvrir `http://localhost:3000`

## Contrôles
- ZQSD / flèches : conduire et tourner
- Espace : saut ; deuxième pression en l'air : flip directionnel
- Maj : boost
- Ctrl : powerslide
- R : replacer la voiture

## Contenu
- Launcher, playlist 1v1/2v2/3v3, garage, profil local, paramètres
- Entraînement libre et match contre des bots
- Arène 3D avec boosts de 12 et 100
- Personnalisation de carrosserie et boost
- Trois ambiances de terrain (variantes visuelles du même terrain)
- Prototype Socket.IO : matchmaking de salles et synchronisation des positions

## Multijoueur / déploiement
GitHub Pages ne peut pas exécuter le serveur temps réel. Déploie l'ensemble sur un hébergeur Node.js (Render, Railway, Fly.io ou VPS), avec une URL HTTPS. Le client charge Socket.IO depuis le même hôte.

## Limites importantes
Ce build n'est pas une reproduction exacte de Rocket League. Les flips sont des impulsions simplifiées, les murs ne reproduisent pas encore la géométrie incurvée physique du jeu original, et le comportement des bots est rudimentaire. La démolition est un événement arcade. Le multijoueur est une base de matchmaking/synchronisation : le premier joueur du salon publie encore l'état du ballon ; il manque une simulation serveur entièrement autoritaire, la validation anti-triche, la vraie gestion de score/temps en réseau, le matchmaking par niveau, la reconnexion et les équipes complètes. Les trois playlists existent en local contre bots ; les parties en ligne demandent encore ces améliorations pour être compétitives et fiables.

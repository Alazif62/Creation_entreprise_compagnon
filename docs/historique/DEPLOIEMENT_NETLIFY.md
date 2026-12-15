# 🚀 GUIDE DE DÉPLOIEMENT NETLIFY - RÉSOLU

## ✅ PROBLÈME RÉSOLU

Le problème "Page not found" sur Netlify était dû au fait que le point d'entrée était `accueil.html` mais Netlify cherche automatiquement `index.html`.

**Solution appliquée :** `accueil.html` a été renommé en `index.html` et tous les liens ont été mis à jour.

---

## 📦 NOUVELLE ARCHIVE PRÊTE

**Fichier :** `portail-pages-separees.zip` (75 Ko)

Cette archive contient :
- ✅ **index.html** - Page d'accueil (ex-accueil.html)
- ✅ **diagnostic.html** - Auto-évaluation
- ✅ **parcours.html** - Timeline des phases
- ✅ **ressources.html** - Téléchargements
- ✅ **temoignages.html** - Success stories
- ✅ **pages/** - Les 6 phases complètes
- ✅ **ressources/** - Documents Word, CSV, JSON
- ✅ **Documentation** - 5 fichiers Markdown

**Note :** L'ancien index.html avec chatbot a été sauvegardé en `index-original-avec-chatbot.html`

---

## 🌐 DÉPLOIEMENT SUR NETLIFY

### Option 1 : Drag & Drop (PLUS SIMPLE)

1. **Extraire l'archive**
   ```bash
   unzip portail-pages-separees.zip
   ```

2. **Aller sur Netlify**
   - Connectez-vous sur [netlify.com](https://netlify.com)
   - Cliquez sur "Add new site" > "Deploy manually"

3. **Glisser-déposer le dossier**
   - Faites glisser le dossier extrait dans la zone de drop
   - Attendez 30 secondes
   - ✅ **Votre site est en ligne !**

4. **Personnaliser l'URL (optionnel)**
   - Site settings > Domain management
   - Change site name : `portail-entrepreneuriat-cnam`
   - URL finale : `portail-entrepreneuriat-cnam.netlify.app`

---

### Option 2 : Depuis GitHub (RECOMMANDÉ POUR MISES À JOUR)

1. **Créer un repo GitHub**
   ```bash
   # Sur votre ordinateur
   cd portail-entrepreneuriat
   git init
   git add .
   git commit -m "Portail entrepreneuriat CNAM"
   git branch -M main
   git remote add origin https://github.com/VOTRE-USERNAME/portail-entrepreneuriat.git
   git push -u origin main
   ```

2. **Connecter à Netlify**
   - Netlify > Add new site > Import from Git
   - Choisir GitHub
   - Sélectionner votre repo
   - Build settings : laisser vide (site statique)
   - Deploy !

3. **Avantages**
   - Déploiement automatique à chaque push
   - Historique des versions
   - Prévisualisation des branches

---

## 🔧 CONFIGURATION NETLIFY (Optionnelle)

### Créer un fichier netlify.toml

Pour plus de contrôle, créez un fichier `netlify.toml` à la racine :

```toml
[build]
  publish = "."
  
[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
  
[[headers]]
  for = "/*"
  [headers.values]
    X-Frame-Options = "DENY"
    X-XSS-Protection = "1; mode=block"
    X-Content-Type-Options = "nosniff"
```

---

## ✅ VÉRIFICATION APRÈS DÉPLOIEMENT

Une fois déployé, testez ces URLs :

```
✅ https://votre-site.netlify.app/
   → Doit afficher la page d'accueil

✅ https://votre-site.netlify.app/diagnostic.html
   → Doit afficher l'auto-évaluation

✅ https://votre-site.netlify.app/parcours.html
   → Doit afficher la timeline

✅ https://votre-site.netlify.app/ressources.html
   → Doit afficher les ressources

✅ https://votre-site.netlify.app/pages/phase1.html
   → Doit afficher la phase 1
```

---

## 🎯 STRUCTURE DU SITE DÉPLOYÉ

```
https://votre-site.netlify.app/
│
├── index.html                     ← Page d'accueil
├── diagnostic.html                ← Auto-évaluation
├── parcours.html                  ← Timeline
├── ressources.html                ← Téléchargements
├── temoignages.html              ← Success stories
│
├── pages/
│   ├── phase1.html
│   ├── phase2.html
│   ├── phase3.html
│   ├── phase4.html
│   ├── phase5.html
│   └── phase6.html
│
└── ressources/
    ├── 01_Fiche_Projet_Initial.docx
    ├── 07_Checklist_Administrative.docx
    ├── ANNUAIRE_Contacts_Utiles.csv
    └── GLOSSAIRE_Entrepreneurial.json
```

---

## 🔗 PARTAGER LE SITE

### URLs à partager avec vos étudiants :

**Page d'accueil :**
```
https://votre-site.netlify.app/
```

**Diagnostic direct :**
```
https://votre-site.netlify.app/diagnostic.html
```

**Phase spécifique :**
```
https://votre-site.netlify.app/pages/phase3.html
```

**Ressources :**
```
https://votre-site.netlify.app/ressources.html
```

---

## 📱 DOMAINE PERSONNALISÉ (Optionnel)

Si vous avez un nom de domaine :

1. **Acheter un domaine** (ex: portail-entrepreneuriat.fr)
2. **Dans Netlify :**
   - Domain management > Add custom domain
   - Entrer votre domaine
3. **Configurer le DNS :**
   - Ajouter les enregistrements fournis par Netlify
   - Attendre propagation (24-48h max)
4. **Activer HTTPS :**
   - Netlify le fait automatiquement avec Let's Encrypt

---

## 🛠️ MISES À JOUR FUTURES

### Si déployé par drag & drop :
1. Modifier les fichiers localement
2. Créer un nouveau ZIP
3. Redéployer sur Netlify (nouveau drag & drop)

### Si déployé depuis GitHub :
1. Modifier les fichiers localement
2. Commit et push :
   ```bash
   git add .
   git commit -m "Mise à jour contenu phase 3"
   git push
   ```
3. Netlify déploie automatiquement !

---

## 🎨 PERSONNALISATION

### Changer les couleurs :

Modifiez les variables CSS dans `index.html` :

```css
:root {
    --color-primary: #8B5A3C;     /* Couleur principale */
    --color-accent: #C17A3D;       /* Couleur accent */
    --color-bg: #FDFBF7;           /* Fond */
}
```

### Ajouter votre logo :

1. Placez votre logo dans le dossier (ex: `logo.png`)
2. Remplacez le `<div class="logo-mark">` par :
   ```html
   <img src="logo.png" alt="Logo" style="width:48px;height:48px">
   ```

---

## 📊 ANALYTICS (Optionnel)

Pour suivre le trafic :

1. **Netlify Analytics** (payant, 9$/mois)
   - Site settings > Analytics > Enable

2. **Google Analytics** (gratuit)
   - Créer une propriété GA4
   - Ajouter le code de suivi avant `</head>` dans toutes les pages

3. **Plausible** (alternative privacy-friendly)
   - Plus simple et respectueux de la vie privée

---

## ✅ CHECKLIST FINALE

Avant de partager avec vos étudiants :

- [ ] Site déployé et accessible
- [ ] Toutes les pages s'affichent correctement
- [ ] Les 6 phases sont accessibles
- [ ] Les ressources se téléchargent
- [ ] Le contact frederic.durand@edu-baudimont.com fonctionne
- [ ] Navigation entre pages fluide
- [ ] Design cohérent sur toutes les pages
- [ ] Responsive (testé sur mobile)
- [ ] URL personnalisée (optionnel)
- [ ] HTTPS activé (automatique sur Netlify)

---

## 🆘 PROBLÈMES COURANTS

### Page blanche
→ Vérifier la console du navigateur (F12)
→ Vérifier que tous les fichiers sont bien uploadés

### Ressources non téléchargeables
→ Vérifier que le dossier `ressources/` est présent
→ Vérifier les chemins relatifs

### Menu ne fonctionne pas
→ Vérifier que tous les liens pointent vers les bons fichiers
→ Vérifier les chemins (index.html, pas accueil.html)

### 404 sur une phase
→ Vérifier que le dossier `pages/` existe
→ Vérifier les noms de fichiers (phase1.html, pas Phase1.html)

---

## 📞 SUPPORT

**Contact technique :** frederic.durand@edu-baudimont.com

**Netlify Support :** https://www.netlify.com/support/

**Documentation Netlify :** https://docs.netlify.com/

---

## 🎉 RÉSUMÉ

✅ **Problème 404 résolu** - index.html est maintenant la page d'accueil  
✅ **Archive prête** - portail-pages-separees.zip (75 Ko)  
✅ **Tous les liens mis à jour** - Navigation fonctionnelle  
✅ **Structure optimisée** - Prête pour Netlify  
✅ **Documentation complète** - Guides inclus  

**VOTRE PORTAIL EST PRÊT À ÊTRE DÉPLOYÉ ! 🚀**

Téléchargez `portail-pages-separees.zip`, extrayez, et glissez-déposez sur Netlify !

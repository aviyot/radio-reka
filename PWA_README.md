# רדיו רקע אמהרית - PWA

## מימוש PWA

האפליקציה כוללת מימוש Progressive Web App (PWA) עם התכונות הבאות:

### תכונות PWA

1. **התקנה** - האפליקציה ניתנת להתקנה על מכשירים ניידים ודסקטופ
2. **עבודה אופליין** - תמיכה בשמירת מעטפת האפליקציה (shell) במטמון
3. **עדכונים אוטומטיים** - עדכון Service Worker ברקע ללא הפסקת ההאזנה
4. **שיתוף תוכן** - שיתוף קישורים דרך Web Share API או העתקה ללוח עם משוב מובנה
5. **מותאם לנייד** - עיצוב רספונסיבי מלא

### הרצה ובדיקה

#### 1. הרצת האפליקציה
```bash
pnpm install
pnpm dev
```

#### 2. בניית פרודקשן ובדיקת PWA
```bash
pnpm build
pnpm start
```

בדפדפן:
- פתח DevTools → Application לבדיקת Service Worker, Manifest ו-Storage
- בדוק התקנה על מכשיר נייד

### קבצים מרכזיים

1. **Service Worker** - `public/sw.js`
2. **Manifest** - `public/manifest.json`
3. **PWA Hook** - `hooks/usePWA.ts`
4. **רכיבי PWA ושיתוף**:
   - `components/PWASettings.tsx` - תפריט ההגדרות (התקנה, שיתוף, תמיכה, גרסה)
   - `components/ShareButton.tsx` - כפתור שיתוף / העתקת קישור
   - `lib/share.ts` - לוגיקת שיתוף והעתקה ללוח
5. **קבצים משלימים**:
   - `public/browserconfig.xml` - הגדרות Windows
   - `public/sitemap.xml` - מפת האתר
   - `public/robots.txt` - הגדרות זחילה

### ניהול גרסאות ועדכונים

מספר הגרסה מוגדר במקום אחד בלבד – השדה `version` ב־`package.json`. התפריט ב-Header מציג אותו ישירות, וה־Service Worker נרשם בכתובת `/sw.js?v=<version>` וקורא ממנה את הגרסה לשמות המטמון. לכן העלאת הגרסה ב־`package.json` מספיקה כדי שהדפדפן יתקין Service Worker חדש וינקה מטמונים ישנים.

העדכונים מנוהלים אוטומטית ברקע על ידי הדפדפן, ללא כפתור בדיקה או מתג עדכון. התקנת Service Worker חדש אינה מרעננת את הדף ואינה מפסיקה את ההאזנה. גרסת הממשק החדשה נטענת בפתיחה הבאה או ברענון יזום.

### הערות

- **HTTPS נדרש** - PWA עובד רק עם HTTPS (או `localhost` בפיתוח)
- **אייקונים** - ודא שכל האייקונים קיימים ב-`public/img/icons/`
- **מטא-תגים** - מוגדרים ב-`app/layout.tsx` דרך `metadata` ו-`viewport`

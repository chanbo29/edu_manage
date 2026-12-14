# Deploying EduManage on Ubuntu VPS with aaPanel (Nginx + SQLite)

This copy is filled in for **western_edu.developerkh.tech** on VPS **31.97.110.70**.
The site path used below is `/www/wwwroot/western_edu.developerkh.tech`.

---

## 1. Point the domain at the VPS

In your DNS panel (wherever `developerkh.tech` is managed), add an **A record**:
`western_edu` → `31.97.110.70`.

## 2. Install the software in aaPanel

**App Store**, then install:

- **Nginx** (any recent version)
- **PHP 8.3** (or 8.4)
- **Node.js version manager**, then install Node **22 LTS**

### PHP 8.3 settings (App Store → PHP 8.3 → Setting)

1. **Install extensions**: `fileinfo`, `opcache`, `pdo_sqlite`, `sqlite3`. Confirm `pdo_sqlite` is
   listed in `php -m` (install it from the same screen if missing).
2. **Disabled functions**: remove `putenv`, `proc_open`, `proc_get_status`, `symlink`, `exec`
   (Composer and `artisan storage:link` need them).
3. Restart PHP.

Check over SSH:

```bash
php -v
php -m | grep -i sqlite      # must show pdo_sqlite
```

## 3. Create the website

**Website → Add site**

- Domain: `western_edu.developerkh.tech`
- Database: **No database** (EduManage uses SQLite — a single file, no database server needed)
- PHP version: **PHP-83**

Then open the site's **Settings**:

- **Site directory** → Running directory: **`/public`** → Save.
  Turn **off** "Anti-XSS attack (open_basedir)" (Laravel needs to read files outside `/public`).
- **URL rewrite** → choose **`laravel5`** → Save. This is equivalent to:

```nginx
location / {
    try_files $uri $uri/ /index.php?$query_string;
}
```

- Optional extra protection (paste into **Config file**, inside the `server { }` block):

```nginx
# Never serve dotfiles (.env, .git) or the SQLite database file
location ~ /\.(?!well-known) { deny all; }
location ~* \.sqlite$ { deny all; }
```

## 4. Upload the project

Option A — **Files** in aaPanel: zip the project **without** `node_modules` and `vendor`,
upload the zip to `/www/wwwroot/western_edu.developerkh.tech`, and extract it.

Option B — Git:

```bash
cd /www/wwwroot/western_edu.developerkh.tech
git clone https://github.com/<you>/edu_manage.git .
```

## 5. Install and build (SSH / aaPanel Terminal)

```bash
cd /www/wwwroot/western_edu.developerkh.tech

composer install --no-dev --optimize-autoloader

cp .env.example .env
nano .env
```

Set these values in `.env`:

```dotenv
APP_NAME="Western University"
APP_ENV=production
APP_DEBUG=false
APP_URL=https://western_edu.developerkh.tech

DB_CONNECTION=sqlite
DB_DATABASE=/www/wwwroot/western_edu.developerkh.tech/database/database.sqlite
DB_FOREIGN_KEYS=true

SESSION_DRIVER=database
SESSION_SECURE_COOKIE=true
```

Then:

```bash
touch database/database.sqlite

php artisan key:generate --force

php artisan migrate --force
php artisan db:seed --force        # demo accounts + sample data (first deploy only)

npm install
npm run build                      # creates public/build

php artisan storage:link
php artisan config:cache
php artisan route:cache
php artisan view:cache
```

> `npm run build` runs `php artisan wayfinder:generate`, so it must run **after** `composer install`.
> If the server has little RAM and the build fails, run `npm run build` on your PC instead and
> upload the `public/build` folder.

## 6. Permissions

```bash
cd /www/wwwroot/western_edu.developerkh.tech
chown -R www:www .
find . -type d -exec chmod 755 {} \;
find . -type f -exec chmod 644 {} \;
chmod -R 775 storage bootstrap/cache
chmod 664 database/database.sqlite
chmod 775 database
```

## 7. SSL

**Website → your site → SSL → Let's Encrypt** → tick the domain → Apply → turn on **Force HTTPS**.

## 8. Test

1. Visit `https://western_edu.developerkh.tech` → EduManage landing page.
2. Log in as `admin@edumanage.test` / `password` → admin dashboard.
3. Log out, log in as `longsoeng@gmail.com` / `password` → teacher portal.
4. Log out, log in as `chanbochheng4@gmail.com` / `password` → student portal.
5. Visit `https://western_edu.developerkh.tech/.env` → must **not** download.
6. Visit `https://western_edu.developerkh.tech/database/database.sqlite` → must **not** download.
7. **Change the demo passwords** (Settings → Security) before sharing the link.

If you see a 500 error: `tail -n 50 storage/logs/laravel.log`.

## 9. Backups

SQLite is a single file, so backing it up is just copying it:

```bash
mkdir -p /www/backup/edumanage
cp /www/wwwroot/western_edu.developerkh.tech/database/database.sqlite \
   /www/backup/edumanage/edumanage-$(date +%F).sqlite
```

Add it as a daily **Cron → Shell Script** task in aaPanel. Delete backups older than 14 days:

```bash
find /www/backup/edumanage -name "*.sqlite" -mtime +14 -delete
```

## 10. Updating later

```bash
cd /www/wwwroot/western_edu.developerkh.tech
# back up database/database.sqlite first! (see step 9)

git pull                       # or upload new files
composer install --no-dev --optimize-autoloader
npm install && npm run build
php artisan migrate --force    # never run migrate:fresh on production
php artisan optimize:clear && php artisan config:cache && php artisan route:cache && php artisan view:cache
chown -R www:www .
```

## Security checklist

- [x] Nginx root is `/public`, so `.env` and `database.sqlite` are outside the web root
- [x] `APP_DEBUG=false`, `APP_ENV=production`
- [x] Dotfiles and `.sqlite` files blocked in Nginx
- [x] HTTPS forced
- [ ] Demo passwords changed
- [ ] Daily database backup cron enabled

FROM composer:2 AS vendor
WORKDIR /app
COPY composer.json composer.lock ./
RUN composer install --no-dev --no-scripts --no-interaction --prefer-dist

FROM php:8.3-cli-alpine
RUN docker-php-ext-install pdo_mysql
WORKDIR /var/www
COPY . .
COPY --from=vendor /app/vendor ./vendor
RUN php artisan package:discover --ansi && chown -R www-data:www-data storage bootstrap/cache
EXPOSE 8000
CMD ["sh", "-c", "php artisan migrate --force && php artisan serve --host=0.0.0.0 --port=8000"]

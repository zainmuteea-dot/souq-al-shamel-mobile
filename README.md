# Souq Al Shamel Mobile

اشتي اسوي تطبيق للجوال متصل بالقاعدة (نفس قاعدة Supabase لموقع السوق الشامل https://alsouq-alshamel.vercel.app، مشروع Supabase: wviryamcttjppbodqaal).
التطبيق لـ:
- العملاء: تصفح المتاجر، السلة، الطلب، التتبع، المحفظة.
- التجار: إضافة المنتجات ورفع الصور واستقبال الطلبات.
مشروع منفصل عن الموقع. لا تغيّر قاعدة البيانات.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/bf505f5d-1605-46ac-acac-4c67d1365df5).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Hosting on Netlify

`netlify.toml` selects Nitro's Netlify preset and publishes the generated `dist` directory. Nitro also packages the TanStack Start request handler as a Netlify Function, so opening or refreshing a route directly works without a static SPA fallback.

The hosting configuration does not change the app's existing shared Supabase project. Sessions stored in the browser on the Lovable domain do not carry over to Netlify; users sign in again with their existing accounts.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

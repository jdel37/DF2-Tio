// Las portadas del blog vienen de la app D2F (ver src/lib/d2f-app.ts)
const appUrl = (process.env.NEXT_PUBLIC_D2F_APP_URL ?? '').trim();
const appImages = appUrl
    ? [{ protocol: new URL(appUrl).protocol.replace(':', ''), hostname: new URL(appUrl).hostname, pathname: '/img/**' }]
    : [];

// Política de contenido (OWASP): scripts propios y Google Analytics; el formulario
// solo habla con este sitio (FormSubmit solo si D2F activa ese respaldo); sin marcos ni objetos.
const formSubmit = process.env.NEXT_PUBLIC_CONTACT_FORMSUBMIT === 'true' ? ' https://formsubmit.co' : '';
const CSP = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    `connect-src 'self'${formSubmit} https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com`,
    "frame-src 'none'",
    "frame-ancestors 'self'",
    "base-uri 'self'",
    `form-action 'self'${formSubmit}`,
    "object-src 'none'",
].join('; ');

/** @type {import('next').NextConfig} */
const nextConfig = {
    images: {
        formats: ['image/avif', 'image/webp'],
        remotePatterns: appImages,
        deviceSizes: [640, 750, 828, 1080, 1200, 1920],
        imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
        qualities: [75, 80, 85],
        minimumCacheTTL: 60 * 60 * 24 * 365,
    },
    compress: true,
    productionBrowserSourceMaps: false,
    poweredByHeader: false,
    devIndicators: false,

    experimental: {
        optimizeCss: false,
    },

    async headers() {
        return [
            {
                source: '/:path*',
                headers: [
                    { key: 'X-DNS-Prefetch-Control', value: 'on' },
                    { key: 'X-Content-Type-Options', value: 'nosniff' },
                    { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
                    // X-XSS-Protection está obsoleto y puede abrir fallas en navegadores viejos: se apaga (OWASP)
                    { key: 'X-XSS-Protection', value: '0' },
                    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
                    { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
                    { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
                    { key: 'Content-Security-Policy', value: CSP },
                    { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
                ],
            },
            {
                source: '/images/:path*',
                headers: [
                    { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
                ],
            },
            {
                source: '/fonts/:path*',
                headers: [
                    { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
                ],
            },
        ];
    },
};

export default nextConfig;

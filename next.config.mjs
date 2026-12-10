// Las portadas del blog vienen de la app D2F (ver src/lib/d2f-app.ts)
const appUrl = (process.env.NEXT_PUBLIC_D2F_APP_URL ?? '').trim();
const appImages = appUrl
    ? [{ protocol: new URL(appUrl).protocol.replace(':', ''), hostname: new URL(appUrl).hostname, pathname: '/img/**' }]
    : [];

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
                    { key: 'X-XSS-Protection', value: '1; mode=block' },
                    { key: 'Referrer-Policy', value: 'origin-when-cross-origin' },
                    { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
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

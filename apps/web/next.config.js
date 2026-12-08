/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@escoramento/contracts'],
  allowedDevOrigins: ['127.0.0.1', 'localhost', '*.localhost'],
  async rewrites() {
    // In development, proxy API calls to the backend
    // This works for both server-side and client-side calls
    if (process.env['NODE_ENV'] === 'development') {
      const apiUrl = process.env['NEXT_PUBLIC_API_URL'] ?? 'http://localhost:3001';
      return [
        {
          source: '/api/public/:path*',
          destination: `${apiUrl}/api/public/:path*`,
        },
        {
          source: '/api/admin/:path*',
          destination: `${apiUrl}/api/admin/:path*`,
        },
      ];
    }
    return [];
  },
};

export default nextConfig;

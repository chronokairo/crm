/** @type {import('next').NextConfig} */
const nextConfig = {
  // Backend (API + Socket.IO) lives inside this Next.js app via custom server.
  // We do NOT use static export anymore; the mobile app (Capacitor) connects
  // to this server over the network.
  images: { unoptimized: true },
};

export default nextConfig;

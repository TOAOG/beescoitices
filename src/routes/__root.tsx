import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";

import appCss from "../styles.css?url";
import { Toaster } from "@/components/ui/sonner";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: import("@tanstack/react-router").ErrorComponentProps) {
  console.error(error);
  const router = useRouter();

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Beescoitices! | Doces e Salgados!" },
      { name: "description", content: "Bateu a fome? Deu vontade de uma coisa gostosa? Então chegou ao lugar certo!" },
      { name: "author", content: "Lovable" },
      { property: "og:title", content: "Beescoitices! | Doces e Salgados!" },
      { property: "og:description", content: "Bateu a fome? Deu vontade de uma coisa gostosa? Então chegou ao lugar certo!" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:site", content: "@Lovable" },
      { name: "twitter:title", content: "Beescoitices! | Doces e Salgados!" },
      { name: "twitter:description", content: "Bateu a fome? Deu vontade de uma coisa gostosa? Então chegou ao lugar certo!" },
      { property: "og:image", content: "https://storage.googleapis.com/gpt-engineer-file-uploads/hX3YfOm5f4fkaYOz5RdAVw5NAwU2/social-images/social-1778265032807-bee.webp" },
      { name: "twitter:image", content: "https://storage.googleapis.com/gpt-engineer-file-uploads/hX3YfOm5f4fkaYOz5RdAVw5NAwU2/social-images/social-1778265032807-bee.webp" },
      { name: "theme-color", content: "#FFC91F" },
      { name: "mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-status-bar-style", content: "default" },
      { name: "apple-mobile-web-app-title", content: "Beescoitices" },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "icon", type: "image/png", href: "/favicon.png?v=2" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png?v=2" },
      // iOS splash screens (apple-touch-startup-image)
      ...[
        { w: 1290, h: 2796, dw: 430, dh: 932, r: 3 },
        { w: 1179, h: 2556, dw: 393, dh: 852, r: 3 },
        { w: 1284, h: 2778, dw: 428, dh: 926, r: 3 },
        { w: 1170, h: 2532, dw: 390, dh: 844, r: 3 },
        { w: 1125, h: 2436, dw: 375, dh: 812, r: 3 },
        { w: 1242, h: 2688, dw: 414, dh: 896, r: 3 },
        { w: 828, h: 1792, dw: 414, dh: 896, r: 2 },
        { w: 750, h: 1334, dw: 375, dh: 667, r: 2 },
        { w: 1620, h: 2160, dw: 810, dh: 1080, r: 2 },
        { w: 1536, h: 2048, dw: 768, dh: 1024, r: 2 },
        { w: 1668, h: 2224, dw: 834, dh: 1112, r: 2 },
        { w: 2048, h: 2732, dw: 1024, dh: 1366, r: 2 },
      ].map(({ w, h, dw, dh, r }) => ({
        rel: "apple-touch-startup-image",
        href: `/splash/splash-${w}x${h}.png`,
        media: `(device-width: ${dw}px) and (device-height: ${dh}px) and (-webkit-device-pixel-ratio: ${r}) and (orientation: portrait)`,
      })),
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,700;9..144,900&family=Nunito:wght@400;600;700&display=swap",
      },
      {
        rel: "stylesheet",
        href: appCss,
      },
    ],

  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <Outlet />
      <Toaster />
    </QueryClientProvider>
  );
}

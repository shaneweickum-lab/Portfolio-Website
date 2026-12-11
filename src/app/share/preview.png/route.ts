import { NextRequest } from "next/server";

/**
 * The site-wide link-preview image. Platforms that play animated GIFs in link previews get the animated
 * tarot-card reveal; everything else (Facebook, LinkedIn, WhatsApp, iMessage, X, search engines…) gets a sharp
 * still of the finished card, which is the animation's last frame.
 */
const ANIMATED_PREVIEW_BOTS = /discordbot|slackbot|slack-imgproxy|telegrambot/i;

export async function GET(request: NextRequest) {
  const animated = ANIMATED_PREVIEW_BOTS.test(request.headers.get("user-agent") ?? "");
  const file = animated ? "shane-weickum-reveal.gif" : "shane-weickum-reveal-final.png";
  const upstream = await fetch(new URL(`/share/${file}`, request.nextUrl.origin));
  if (!upstream.ok || !upstream.body) return new Response("Not found", { status: 404 });
  return new Response(upstream.body, {
    headers: {
      "Content-Type": animated ? "image/gif" : "image/png",
      // The answer depends on who is asking, so caches must key on the user agent.
      Vary: "User-Agent",
      "Cache-Control": "public, max-age=0, s-maxage=3600, must-revalidate",
    },
  });
}

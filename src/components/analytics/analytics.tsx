import { Analytics as VercelAnalytics } from "@vercel/analytics/next";
import { CONSENT_COOKIE, REGION_COOKIE } from "@/lib/consent";
import { ConsentBanner } from "./consent-banner";
import { GtmLoader } from "./gtm-loader";

const gtmId = process.env.NEXT_PUBLIC_GTM_ID;

/**
 * Google Consent Mode v2 defaults. Must run in <head> before any Google tag.
 * Ads storage stays denied: Angyza AI runs no ads.
 */
const consentDefaults = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}window.gtag=gtag;
(function(){var c=document.cookie,m=c.match(/(?:^|; )${CONSENT_COOKIE}=(granted|denied)/),r=c.match(/(?:^|; )${REGION_COOKIE}=(consent|default)/);
var choice=m&&m[1],ask=!r||r[1]==="consent",ok=choice==="granted"||(!choice&&!ask);
gtag("consent","default",{ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied",analytics_storage:ok?"granted":"denied",functionality_storage:"granted",security_storage:"granted"});})();`;

export function AnalyticsHead() {
  if (!gtmId) return null;
  return <script id="consent-defaults" dangerouslySetInnerHTML={{ __html: consentDefaults }} />;
}

export function AnalyticsBody() {
  return (
    <>
      {gtmId ? <GtmLoader gtmId={gtmId} /> : null}
      <VercelAnalytics />
      <ConsentBanner />
    </>
  );
}

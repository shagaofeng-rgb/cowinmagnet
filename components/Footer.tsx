"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Mail, MapPin, Phone } from "lucide-react";
import BrandIcon from "@/components/BrandIcon";
import { site } from "@/data/site";
import { homeProductFamilies } from "@/lib/homeProductTaxonomy";
import { getDictionary, getDirection, getLocaleFromPath, localizeHref } from "@/lib/i18n";
import { getPublicUi } from "@/lib/publicUi";
import { industrialTechnologyLabels } from "@/lib/industrialHomeLocale";
import { getMarketingCopy, marketingPreferenceEvent } from "@/lib/marketingConsent";

const whatsappChatUrl = `https://wa.me/${site.whatsapp}`;
const whatsappQrUrl = "/images/qr-whatsapp-cowinmagnet.png";
const wechatQrUrl = "/images/qr-wechat-david.png";

export function Footer() {
  const pathname = usePathname();
  const locale = getLocaleFromPath(pathname);
  const t = getDictionary(locale);
  const ui = getPublicUi(locale);
  const dir = getDirection(locale);
  const homePath = localizeHref("/", locale);
  const infoLinks = [
    { label: ui.home, href: "/" },
    { label: t.nav.products, href: "/products" },
    { label: ui.industries, href: "/industries" },
    { label: industrialTechnologyLabels[locale], href: "#home-technology" },
    { label: "OEM/ODM", href: "#home-engineering" },
    { label: t.nav.blog, href: "/blog" },
    { label: t.nav.news, href: "/news" },
    { label: ui.search, href: "/search" },
    { label: t.nav.about, href: "/about" },
    { label: t.nav.contact, href: "/contact" },
    { label: ui.privacy, href: "/privacy-policy" },
    { label: ui.terms, href: "/terms" }
  ];
  return (
    <footer className="footer footer-industrial" dir={dir}>
      <div className="footer-grid">
        <div className="footer-brand">
          <Link href={localizeHref("/", locale)} className="footer-brand-mark" aria-label={`COWIN MAGNET — ${ui.home}`}>
            <Image src="/images/cowin-logo.png" width={82} height={82} alt="COWIN MAGNET logo" />
            <span>COWIN MAGNET</span>
          </Link>
          <p>{t.footer.brandText}</p>
          <div className="footer-badges">
            <span>OEM/ODM</span>
            <span>{ui.globalB2b}</span>
            <span>{ui.serviceFirst}</span>
          </div>
          <Link className="footer-quote-link" href={localizeHref("/request-quote", locale)}>
            {t.common.getQuote} <ArrowRight size={16} aria-hidden />
          </Link>
        </div>

        <div className="footer-links">
          <h3>{ui.navigationLinks}</h3>
          <ul>
            {infoLinks.map((item) => (
              <li key={item.href}>
                <Link href={item.href.startsWith("#") ? homePath + item.href : localizeHref(item.href, locale)}>{item.label}</Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="footer-links">
          <h3>{t.nav.products}</h3>
          <ul>
            {homeProductFamilies.map((family, index) => family === "other" ? null : (
              <li key={family}>
                <Link href={`${localizeHref("/products", locale)}?family=${family}`}>{ui.homeCategories[index + 1]}</Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="footer-contact-card">
          <h3>{ui.contacts}</h3>
          <a href={site.googleMapsUrl} target="_blank" rel="noopener noreferrer nofollow" className="footer-contact-line">
            <MapPin size={19} aria-hidden />
            <span>{site.address}</span>
          </a>
          <a href={whatsappChatUrl} target="_blank" rel="noopener noreferrer nofollow" className="footer-contact-line" data-whatsapp-placement="footer-phone" data-whatsapp-component="site-footer">
            <Phone size={19} aria-hidden />
            <bdi>{site.phone}</bdi>
          </a>
          <a href={`mailto:${site.email}`} className="footer-contact-line">
            <Mail size={19} aria-hidden />
            <span>{site.email}</span>
          </a>
          <div className="footer-chat">
            <span>{ui.chatNow}</span>
            <a href={whatsappChatUrl} target="_blank" rel="noopener noreferrer nofollow" data-whatsapp-placement="footer-chat" data-whatsapp-component="site-footer">WhatsApp</a>
          </div>
        </div>

        <div className="footer-connect">
          <h3>{ui.connect}</h3>
          <div className="footer-qr-grid">
            <figure>
              <Image src={whatsappQrUrl} width={168} height={168} alt={`WhatsApp — ${ui.connect} COWIN MAGNET`} />
              <figcaption>WhatsApp</figcaption>
            </figure>
            <figure>
              <Image src={wechatQrUrl} width={168} height={168} alt="WeChat — David, COWIN MAGNET" />
              <figcaption>WeChat</figcaption>
            </figure>
          </div>
          <div className="footer-social-buttons" aria-label={ui.connect}>
            <a href={`mailto:${site.email}`} aria-label={site.email}><Mail size={22} aria-hidden /></a>
            <a href={whatsappChatUrl} target="_blank" rel="noopener noreferrer nofollow" aria-label="WhatsApp" data-whatsapp-placement="footer-social" data-whatsapp-component="site-footer">
              <BrandIcon name="whatsapp" />
            </a>
            <a href={site.social.tiktok} target="_blank" rel="noopener noreferrer nofollow" aria-label="TikTok">
              <BrandIcon name="tiktok" />
            </a>
            <a href={site.social.facebook} target="_blank" rel="noopener noreferrer nofollow" aria-label="Facebook">
              <BrandIcon name="facebook" />
            </a>
          </div>
        </div>
      </div>
      <div className="footer-bottom">
        <span>&copy; {new Date().getFullYear()} {site.legalName}</span>
        <Link href={homePath}>{ui.home} <ArrowRight size={16} aria-hidden /></Link>
        {/^\d+$/.test(process.env.NEXT_PUBLIC_META_PIXEL_ID || "") && (
          <button type="button" className="footer-preference-button" onClick={() => window.dispatchEvent(new Event(marketingPreferenceEvent))}>{getMarketingCopy(locale)[0]}</button>
        )}
      </div>
    </footer>
  );
}

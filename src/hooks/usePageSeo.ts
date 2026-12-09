import { useEffect } from 'react';

export interface PageSeoConfig {
  title: string;
  description: string;
  canonicalPath?: string;
  noIndex?: boolean;
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(
    `meta[${attr}="${key}"]`
  );
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href: string) {
  let link = document.head.querySelector<HTMLLinkElement>(
    'link[rel="canonical"]'
  );
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

/**
 * Dynamically updates <title>, SEO meta description, OpenGraph, Twitter Card,
 * robots directive, and canonical URL for every route.
 */
export function usePageSeo({
  title,
  description,
  canonicalPath,
  noIndex = false,
}: PageSeoConfig) {
  useEffect(() => {
    const fullTitle = title.includes('Round') ? title : `${title} — Round`;
    document.title = fullTitle;

    upsertMeta('name', 'description', description);
    upsertMeta('property', 'og:title', fullTitle);
    upsertMeta('property', 'og:description', description);
    upsertMeta('property', 'og:site_name', 'Round');
    upsertMeta('name', 'twitter:title', fullTitle);
    upsertMeta('name', 'twitter:description', description);
    upsertMeta(
      'name',
      'robots',
      noIndex ? 'noindex, nofollow' : 'index, follow'
    );

    if (typeof window !== 'undefined') {
      const path = canonicalPath ?? window.location.pathname;
      const url = window.location.origin + path;
      upsertMeta('property', 'og:url', url);
      upsertCanonical(url);
    }
  }, [title, description, canonicalPath, noIndex]);
}

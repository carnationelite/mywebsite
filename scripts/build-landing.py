#!/usr/bin/env python3
"""
Build a Google Ads landing page from a JSON config. Standard library only.

  python3 scripts/build-landing.py scripts/landing-configs/auto-repair-dallas.json

Generic sections (hero, problems, services, why, reviews, process, book, location,
FAQ, final CTA, sticky bar) live here. Everything specific to a page (copy, links,
FAQ, schema facts) lives in the config. The header and footer are copied from
services/check-engine-light-dallas.html so they stay identical to the site.

Business facts (phone, address, hours, email, booking URL) come from
scripts/business-facts.json, not from the config.
"""
import html, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = 'https://carnationelite.com'
FACTS = json.load(open(os.path.join(ROOT, 'scripts', 'business-facts.json'), encoding='utf-8'))
PHONE_TEL = 'tel:' + FACTS['phone_e164']
PHONE_TXT = '(214) 597-4922'
EMAIL = FACTS['email']
ADDR = FACTS['address']
BOOK_URL = FACTS['booking_url']
AREAS = ['Dallas', 'Richardson', 'Plano', 'Garland', 'Addison', 'Mesquite', 'Irving', 'Carrollton']


def e(s):
    return html.escape(s, quote=True)


def shared_chrome():
    """Header and footer from an existing, approved service page."""
    src = open(os.path.join(ROOT, 'services', 'check-engine-light-dallas.html'), encoding='utf-8').read()
    header = re.search(r'<header class="main-header-two">.*?</header>', src, re.S).group(0)
    footer = re.search(r'<footer.*?</footer>', src, re.S).group(0)
    # The header's "Book Now" button stays on this page instead of opening a new tab.
    header = re.sub(r'<a href="https://calendly\.com/[^"]*" class="thm-btn" target="_blank" rel="noopener">',
                    '<a href="#book" class="thm-btn" data-book>', header)
    return header, footer


def schema(cfg):
    url = SITE + cfg['path']
    biz_ref = {'@id': SITE + '/#business'}
    graph = [
        {
            '@type': 'WebPage', '@id': url + '#webpage', 'url': url, 'name': cfg['title'],
            'description': cfg['description'], 'inLanguage': 'en-US',
            'isPartOf': {'@id': SITE + '/#website'} if False else {'@type': 'WebSite', 'url': SITE + '/', 'name': 'CarNation Elite'},
            'about': biz_ref, 'breadcrumb': {'@id': url + '#breadcrumb'},
            'primaryImageOfPage': {'@type': 'ImageObject', 'url': cfg['og_image']},
        },
        {
            '@type': 'BreadcrumbList', '@id': url + '#breadcrumb',
            'itemListElement': [
                {'@type': 'ListItem', 'position': 1, 'name': 'Home', 'item': SITE + '/'},
                {'@type': 'ListItem', 'position': 2, 'name': 'Services', 'item': SITE + '/services.html'},
                {'@type': 'ListItem', 'position': 3, 'name': cfg['breadcrumb'], 'item': url},
            ],
        },
        {
            '@type': ['LocalBusiness', 'AutoRepair'], '@id': SITE + '/#business',
            'name': FACTS['name'], 'url': SITE, 'telephone': FACTS['phone_schema'], 'email': EMAIL,
            'image': cfg['og_image'],
            'address': {'@type': 'PostalAddress', 'streetAddress': ADDR['street'], 'addressLocality': ADDR['city'],
                        'addressRegion': ADDR['region'], 'postalCode': ADDR['postal'], 'addressCountry': 'US'},
            'geo': {'@type': 'GeoCoordinates', 'latitude': 32.9334396, 'longitude': -96.7449699},
            'openingHoursSpecification': [{'@type': 'OpeningHoursSpecification',
                'dayOfWeek': ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
                'opens': '09:00', 'closes': '18:00'}],
            'areaServed': [{'@type': 'City', 'name': c, 'addressRegion': 'TX'} for c in AREAS],
        },
        {
            '@type': 'Service', '@id': url + '#service', 'name': cfg['service_name'],
            'serviceType': 'Auto repair', 'description': cfg['service_description'],
            'provider': biz_ref,
            'areaServed': [{'@type': 'City', 'name': c, 'addressRegion': 'TX'} for c in AREAS],
        },
        {
            '@type': 'FAQPage', '@id': url + '#faq',
            'mainEntity': [{'@type': 'Question', 'name': f['q'],
                            'acceptedAnswer': {'@type': 'Answer', 'text': f['a']}} for f in cfg['faq']['items']],
        },
    ]
    graph[0].pop('isPartOf')  # keep the graph simple; no unverified WebSite entity
    return json.dumps({'@context': 'https://schema.org', '@graph': graph}, indent=2, ensure_ascii=False)


def call_btn(cls='lp-btn lp-btn--call', label=None, where=''):
    return ('<a href="%s" class="%s"%s><i class="fas fa-phone" aria-hidden="true"></i> %s</a>'
            % (PHONE_TEL, cls, (' data-where="%s"' % where if where else ''), label or 'Call ' + PHONE_TXT))


def book_btn(cls='lp-btn lp-btn--book', label='Book Appointment Online', where=''):
    return ('<a href="#book" class="%s" data-book%s><i class="far fa-calendar-check" aria-hidden="true"></i> %s</a>'
            % (cls, (' data-where="%s"' % where if where else ''), label))


def render(cfg):
    header, footer = shared_chrome()
    url = SITE + cfg['path']
    h = cfg['hero']
    out = []
    add = out.append

    add('<!DOCTYPE html>\n<html lang="en">\n<head>')
    add('    <script src="/assets/js/analytics.js"></script>')
    add('    <script src="/assets/js/ga4-events.js" defer></script>')
    add('    <script src="/assets/js/site-nav.js" defer></script>')
    add('    <script src="/assets/js/gtm-loader.js"></script>')
    add('    <meta charset="UTF-8"/>')
    add('    <meta name="viewport" content="width=device-width,initial-scale=1.0"/>')
    add('    <title>%s</title>' % e(cfg['title']))
    add('    <meta name="description" content="%s"/>' % e(cfg['description']))
    add('    <meta name="author" content="CarNation Elite"/>')
    add('    <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1"/>')
    add('    <meta name="geo.region" content="US-TX"/>')
    add('    <meta name="geo.placename" content="Dallas, Texas"/>')
    add('    <link rel="canonical" href="%s"/>' % url)
    add('    <meta property="og:type" content="website"/>')
    add('    <meta property="og:title" content="%s"/>' % e(cfg['og_title']))
    add('    <meta property="og:description" content="%s"/>' % e(cfg['description']))
    add('    <meta property="og:url" content="%s"/>' % url)
    add('    <meta property="og:site_name" content="CarNation Elite"/>')
    add('    <meta property="og:image" content="%s"/>' % cfg['og_image'])
    add('    <meta property="og:image:alt" content="%s"/>' % e(cfg['og_image_alt']))
    add('    <meta name="twitter:card" content="summary_large_image"/>')
    add('    <meta name="twitter:title" content="%s"/>' % e(cfg['og_title']))
    add('    <meta name="twitter:description" content="%s"/>' % e(cfg['description']))
    add('    <meta name="twitter:image" content="%s"/>' % cfg['og_image'])
    add('    <link rel="icon" type="image/png" sizes="32x32" href="../assets/images/favicons/favicon-32x32.png"/>')
    add('    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css"/>')
    add('    <link rel="preconnect" href="https://fonts.googleapis.com/">')
    add('    <link rel="preconnect" href="https://fonts.gstatic.com/" crossorigin>')
    add('    <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;600;700;800&display=swap" rel="stylesheet">')
    add('    <link rel="stylesheet" href="../assets/css/bootstrap.min.css"/>')
    add('    <link rel="stylesheet" href="../assets/css/style.css"/>')
    add('    <link rel="stylesheet" href="../assets/css/responsive.css"/>')
    add('    <link rel="stylesheet" href="../assets/css/lp.css"/>')
    add('    <script type="application/ld+json">\n%s\n    </script>' % schema(cfg))
    add('</head>\n<body class="custom-cursor lp">\n<div class="page-wrapper">')
    add(header)
    add('<main id="main-content">')

    # A. hero
    add('<section class="lp-hero"><div class="container">')
    add('  <h1>%s</h1>' % e(h['h1']))
    add('  <p class="lp-hero__sub">%s</p>' % e(h['sub']))
    add('  <div class="lp-hero__cta">%s%s</div>' % (call_btn(where='hero'), book_btn(where='hero')))
    add('  <p class="lp-hero__offer">%s</p>' % e(h['offer']))
    add('  <ul class="lp-chips">%s</ul>' % ''.join('<li>%s</li>' % e(c) for c in h['chips']))
    add('</div></section>')

    # B. problems
    p = cfg['problems']
    add('<section class="lp-section"><div class="container">')
    add('  <h2>%s</h2><p class="lp-intro">%s</p>' % (e(p['h2']), e(p['intro'])))
    add('  <ul class="lp-tiles">%s</ul>' % ''.join(
        '<li><a href="%s">%s <i class="fas fa-chevron-right" aria-hidden="true"></i></a></li>' % (e(i['href']), e(i['label']))
        for i in p['items']))
    add('</div></section>')

    # C. services
    s = cfg['services']
    add('<section class="lp-section lp-section--alt"><div class="container">')
    add('  <h2>%s</h2><p class="lp-intro">%s</p>' % (e(s['h2']), e(s['intro'])))
    add('  <ul class="lp-cards">%s</ul>' % ''.join(
        '<li><a href="%s"><h3>%s</h3><p>%s</p></a></li>' % (e(i['href']), e(i['label']), e(i['text'])) for i in s['items']))
    add('</div></section>')

    # D. why
    w = cfg['why']
    im = w['image']
    add('<section class="lp-section"><div class="container"><div class="row align-items-center">')
    add('  <div class="col-lg-7"><h2>%s</h2><ul class="lp-why">%s</ul></div>' % (e(w['h2']), ''.join(
        '<li><h3>%s</h3><p>%s</p></li>' % (e(i['h']), e(i['p'])) for i in w['items'])))
    add('  <div class="col-lg-5"><img class="lp-photo" src="%s" srcset="%s 768w, %s 1200w" sizes="(min-width:992px) 40vw, 100vw" alt="%s" width="%d" height="%d" loading="lazy" decoding="async"></div>'
        % (im['src_1x'], im['src_1x'], im['src_2x'], e(im['alt']), im['width'], im['height']))
    add('</div></div></section>')

    # E. reviews
    r = cfg['reviews']
    add('<section class="lp-section lp-section--alt"><div class="container">')
    add('  <h2>%s</h2>' % e(r['h2']))
    add('  <div class="lp-reviews">%s</div>' % ''.join(
        '<figure><div class="lp-stars" aria-label="5 out of 5 stars">★★★★★</div><blockquote>“%s”</blockquote><figcaption>%s, Google review</figcaption></figure>'
        % (e(i['text']), e(i['name'])) for i in r['items']))
    add('  <p class="lp-center"><a href="%s" target="_blank" rel="noopener">%s</a></p>' % (e(r['link']), e(r['link_text'])))
    add('</div></section>')

    # F. process
    pr = cfg['process']
    add('<section class="lp-section"><div class="container">')
    add('  <h2>%s</h2><ol class="lp-steps">%s</ol>' % (e(pr['h2']), ''.join(
        '<li><strong>%s</strong><span>%s</span></li>' % (e(i['h']), e(i['p'])) for i in pr['steps'])))
    add('</div></section>')

    # G. booking
    b = cfg['book']
    add('<section class="lp-section lp-section--dark" id="book"><div class="container">')
    add('  <h2>%s</h2><p class="lp-intro">%s</p>' % (e(b['h2']), e(b['intro'])))
    add('  <div class="lp-book__cta">%s</div>' % call_btn(where='book'))
    add('  <button type="button" class="lp-btn lp-btn--book lp-book__open" data-book-open aria-controls="lp-calendly" aria-expanded="false"><i class="far fa-calendar-check" aria-hidden="true"></i> Show Available Times</button>')
    add('  <div id="lp-calendly" class="lp-calendly" data-url="%s" hidden></div>' % e(b['calendly']))
    add('  <p class="lp-book__fallback"><a href="%s" target="_blank" rel="noopener">Having trouble? Open the booking page in a new tab (opens in a new tab).</a></p>' % e(b['calendly']))
    add('</div></section>')

    # H. location
    l = cfg['location']
    add('<section class="lp-section"><div class="container"><div class="lp-location">')
    add('  <div><h2>%s</h2><p><strong>%s</strong><br>%s</p><p>%s</p><p>%s</p><p><a href="%s">%s</a> &middot; <a href="mailto:%s">%s</a></p></div>'
        % (e(l['h2']), e(l['address']), e(l['near']), e(l['hours']), e(l['areas']), PHONE_TEL, PHONE_TXT, EMAIL, EMAIL))
    add('  <div class="lp-location__btns">%s<a href="%s" class="lp-btn lp-btn--ghost" target="_blank" rel="noopener"><i class="fas fa-location-arrow" aria-hidden="true"></i> Get Directions <span class="lp-vh">(opens in a new tab)</span></a></div>'
        % (call_btn(where='location'), e(l['directions'])))
    add('</div>')
    # Map loads only when asked, so no Google Maps code runs on first load.
    if l.get('map_embed'):
        add('  <div class="lp-map" id="lp-map" data-src="%s"><button type="button" class="lp-btn lp-btn--ghost" data-map-open><i class="fas fa-map-marked-alt" aria-hidden="true"></i> Show Map</button></div>' % e(l['map_embed']))
    add('</div></section>')

    # I. FAQ
    f = cfg['faq']
    add('<section class="lp-section lp-section--alt"><div class="container lp-narrow">')
    add('  <h2>%s</h2>%s' % (e(f['h2']), ''.join(
        '<div class="lp-faq"><h3>%s</h3><p>%s</p></div>' % (e(i['q']), e(i['a'])) for i in f['items'])))
    add('  <p class="lp-center"><a href="../warranty.html">Warranty details</a> &middot; <a href="../services.html">All services</a> &middot; <a href="../transparent-pricing.html">Published prices</a></p>')
    add('</div></section>')

    # J. final CTA
    fi = cfg['final']
    add('<section class="lp-final"><div class="container">')
    add('  <h2>%s</h2><p>%s</p>' % (e(fi['h2']), e(fi['p'])))
    add('  <div class="lp-hero__cta">%s%s</div>' % (call_btn(where='final'), book_btn(where='final')))
    add('  <p class="lp-final__addr">%s &middot; %s</p>' % (e(l['address']), e(l['hours'])))
    add('</div></section>')

    add('</main>')
    add(footer)
    add('</div>')

    # Sticky mobile bar
    add('<nav class="lp-bar" aria-label="Call or book">%s%s</nav>' % (
        call_btn('lp-bar__btn lp-bar__call', 'Call Now'), book_btn('lp-bar__btn lp-bar__book', 'Book Appointment')))
    add('<script src="/assets/js/lp.js" defer></script>')
    add('</body>\n</html>\n')
    return '\n'.join(out)


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    cfg = json.load(open(sys.argv[1], encoding='utf-8'))
    dest = os.path.join(ROOT, cfg['path'].lstrip('/'))
    open(dest, 'w', encoding='utf-8').write(render(cfg))
    print('wrote', os.path.relpath(dest, ROOT))


if __name__ == '__main__':
    main()

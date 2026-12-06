"""Bind the shared public template directly to production navigation."""

def adapt_web(source):
    old = "  state = {\n    lang: this.props.lang ?? 'sl',\n    aboutPhoto: this.props.aboutPhoto ?? false, notes: this.props.showNotes ?? false,\n"
    new = "  state = {\n    lang: window.__mrkProduction?.lang ?? this.props.lang ?? 'sl',\n    aboutPhoto: this.props.aboutPhoto ?? false, notes: this.props.showNotes ?? false,\n"
    if source.count(old) != 1:
        raise ValueError('Production adapter no longer matches web template: ' + old[:80])
    source = source.replace(old, new, 1)

    old = "    view: 'desktop', page: 'home', lb: null, filter: 'all', priorityPhoto: null, slides: { tiling: 0, decor: 0 }, galleryRows: 1, active: 'domov',\n    f: { ...EMPTY }, err: {}, sent: false, sending: false, w: 1200, drag: false, site: {},\n  };\n"
    new = "    view: 'desktop', page: 'home', lb: null, filter: 'all', priorityPhoto: null, slides: { tiling: 0, decor: 0 }, galleryRows: 1, active: 'domov',\n    f: { ...EMPTY }, err: {}, sent: false, sending: false, w: 1200, drag: false, site: window.__mrkProduction?.content || {},\n  };\n"
    if source.count(old) != 1:
        raise ValueError('Production adapter no longer matches web template: ' + old[:80])
    source = source.replace(old, new, 1)

    old = "    };\n    window.addEventListener('message', this.onSiteMessage);\n    window.parent.postMessage({ mrkSite: 'request' }, '*');\n    const el = this.rootRef.current;\n"
    new = "    };\n    if (window.__mrkProduction) {\n      this.onProductionContent = event => {\n        const first = !this.receivedProductionContent;\n        this.receivedProductionContent = true;\n        if (first) this.loadedInitialRoute = false;\n        this.onSiteMessage({ source: window.parent, data: { mrkSite: 'state', site: event.detail, ...(first ? { route: window.location.hash || '#' + window.__mrkProduction.lang } : {}) } });\n      };\n      window.addEventListener('mrk-content', this.onProductionContent);\n      if (window.__mrkProduction.latest) this.onProductionContent({ detail: window.__mrkProduction.latest });\n      this.loadedInitialRoute = true;\n      this.onProductionRoute = () => this.loadRoute(window.location.hash || '#' + window.__mrkProduction.lang, { focus: false });\n      window.addEventListener('popstate', this.onProductionRoute);\n      this.onProductionRoute();\n    } else {\n      window.addEventListener('message', this.onSiteMessage);\n      window.parent.postMessage({ mrkSite: 'request' }, '*');\n    }\n    const el = this.rootRef.current;\n"
    if source.count(old) != 1:
        raise ValueError('Production adapter no longer matches web template: ' + old[:80])
    source = source.replace(old, new, 1)

    old = "    window.removeEventListener('message', this.onSiteMessage);\n    clearTimeout(this.enquiryTimer);\n"
    new = "    window.removeEventListener('message', this.onSiteMessage);\n    if (this.onProductionRoute) window.removeEventListener('popstate', this.onProductionRoute);\n    if (this.onProductionContent) window.removeEventListener('mrk-content', this.onProductionContent);\n    clearTimeout(this.enquiryTimer);\n"
    if source.count(old) != 1:
        raise ValueError('Production adapter no longer matches web template: ' + old[:80])
    source = source.replace(old, new, 1)

    old = "      document.documentElement.lang = lang;\n      window.parent.postMessage({ mrkLanguage: lang }, '*');\n    }\n"
    new = "      document.documentElement.lang = lang;\n      if (!window.__mrkProduction) window.parent.postMessage({ mrkLanguage: lang }, '*');\n    }\n"
    if source.count(old) != 1:
        raise ValueError('Production adapter no longer matches web template: ' + old[:80])
    source = source.replace(old, new, 1)

    old = "  publishRoute(route, lang = this.state.lang, historyAction = 'push') {\n    if (window.parent === window) return;\n    const galleryDetail = route.priorityPhoto ? '/photo/' + route.priorityPhoto : route.filter !== 'all' ? '/' + route.filter : '';\n"
    new = "  publishRoute(route, lang = this.state.lang, historyAction = 'push') {\n    if (window.parent === window && !window.__mrkProduction) return;\n    const galleryDetail = route.priorityPhoto ? '/photo/' + route.priorityPhoto : route.filter !== 'all' ? '/' + route.filter : '';\n"
    if source.count(old) != 1:
        raise ValueError('Production adapter no longer matches web template: ' + old[:80])
    source = source.replace(old, new, 1)

    old = "      : route.active === 'kontakt' ? '/contact' : '';\n    window.parent.postMessage({ mrkRoute: historyAction, hash: '#' + lang + suffix }, '*');\n  }\n"
    new = "      : route.active === 'kontakt' ? '/contact' : '';\n    const hash = '#' + lang + suffix;\n    if (window.__mrkProduction) {\n      const path = lang === 'en' ? '/en/' : '/';\n      if (window.location.pathname !== path) window.location.assign(path + (suffix ? hash : ''));\n      else if (window.location.hash !== hash) {\n        if (historyAction === 'replace') history.replaceState(null, '', hash);\n        else history.pushState(null, '', hash);\n      }\n    } else {\n      window.parent.postMessage({ mrkRoute: historyAction, hash }, '*');\n    }\n  }\n"
    if source.count(old) != 1:
        raise ValueError('Production adapter no longer matches web template: ' + old[:80])
    source = source.replace(old, new, 1)

    return source

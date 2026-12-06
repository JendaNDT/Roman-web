import importlib
import json
from pathlib import Path
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'tools'))
build = importlib.import_module('build_production')


class ProductionBuildTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.template = build.adapt_web((ROOT / 'src/web.html').read_text())
        cls.recipe = json.loads((ROOT / 'src/web.bundle.json').read_text())
        cls.site = json.loads((ROOT / 'src/defaults.json').read_text())

    def test_direct_public_page_has_no_demo_form_or_admin(self):
        html = build.render(self.template, self.recipe, self.site, 'sl', '', '')
        self.assertIn('<html lang="sl"', html)
        self.assertIn('Pokličite ali pišite za ponudbo.', html)
        self.assertIn('/assets/8fe7df74405f3c55.js', html)
        self.assertIn('/assets/web-fonts.css', html)
        self.assertIn('/assets/web-layout.css', html)
        self.assertNotIn('@stylesheet:', html)
        self.assertNotIn('<form ', html)
        self.assertNotIn('noindex', html)
        self.assertNotIn('id="admin-panel"', html)
        self.assertNotIn('tally.so', html)

    def test_english_has_own_canonical_and_external_form_link(self):
        html = build.render(self.template, self.recipe, self.site, 'en', 'EXAMPLE', 'https://example.test')
        self.assertIn('<html lang="en"', html)
        self.assertIn('rel="canonical" href="https://example.test/en/"', html)
        self.assertIn('hreflang="sl" href="https://example.test/"', html)
        self.assertIn('https://tally.so/embed/EXAMPLE?', html)
        self.assertIn('https://tally.so/r/EXAMPLE', html)
        self.assertNotIn('<form ', html)

    def test_content_cannot_terminate_configuration_script(self):
        self.assertNotIn('</script>', build.pack({'a': '</script>'}))


if __name__ == '__main__':
    unittest.main()

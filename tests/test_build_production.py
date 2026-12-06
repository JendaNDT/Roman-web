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


class AdminBuildTests(unittest.TestCase):
    config = {'supabaseUrl': 'https://abcdefgh.supabase.co', 'supabaseAnonKey': 'sb_publishable_example123456', 'bucket': 'media'}

    @classmethod
    def setUpClass(cls):
        cls.defaults = json.loads((ROOT / 'src/defaults.json').read_text())
        cls.files, _ = build.admin_files(cls.config, cls.defaults)

    def test_editor_is_hidden_from_search_and_talks_only_to_own_origin(self):
        editor = self.files['editor.html']
        self.assertIn('<meta name="robots" content="noindex,nofollow">', editor)
        self.assertNotIn(", '*');", editor)
        self.assertIn("window.location.replace('/admin/')", editor)
        self.assertIn('https://abcdefgh.supabase.co/storage/v1/object/public/media/', editor)
        self.assertNotIn('/* @demo-model */', editor)
        self.assertIn('Shranjene spremembe so osnutek.', editor)

    def test_host_contains_public_settings_only(self):
        host = self.files['admin.js']
        self.assertIn('sb_publishable_example123456', host)
        self.assertNotIn('/* @config */', host)
        self.assertNotIn('/* @migrations */', host)
        self.assertIn('function updateDefaultTranslations', host)
        self.assertIn('noindex', self.files['index.html'])

    def test_public_runtime_contains_filter_for_unpublished_photos(self):
        runtime = build.runtime_script(self.config, self.defaults)
        self.assertIn('function publicSite(site)', runtime)
        self.assertIn('project.published', runtime)
        self.assertNotIn('/* @public-site */', runtime)


if __name__ == '__main__':
    unittest.main()

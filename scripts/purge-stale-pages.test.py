import runpy
import unittest

candidates = runpy.run_path('scripts/purge-stale-pages.py')['candidates']
SHA = 'a' * 40


class PurgeTests(unittest.TestCase):
    def test_selects_only_audited_plain_html_paths(self):
        report = {'status': 'pending', 'expected_revision': SHA, 'routes': []}
        for path, current, cache in [
            ('/', False, 'HIT'), ('/posts/vpn/', False, 'STALE'),
            ('/news/', False, 'MISS'), ('/en/', True, 'HIT'),
            ('//other.example/', False, 'HIT'), ('/home/?query=x', False, 'HIT'),
            ('/assets/a.css', False, 'HIT'), ('/posts/vpn/', False, 'HIT'),
        ]:
            report['routes'].append({'route': path, 'current': current, 'cf_cache_status': cache})
        self.assertEqual(candidates(report, SHA), ['https://www.ermao.net/', 'https://www.ermao.net/posts/vpn/'])
        self.assertEqual(candidates(report, 'b' * 40), [])
        report['status'] = 'error'
        self.assertEqual(candidates(report, SHA), [])

    def test_cached_404_requires_verified_fresh_copy(self):
        route = {'route': '/blog/new/', 'current': False, 'http_status': 404, 'cf_cache_status': 'HIT'}
        report = {'status': 'pending', 'expected_revision': SHA, 'routes': [route]}
        self.assertEqual(candidates(report, SHA), [])
        route['fresh_release_verified'] = True
        self.assertEqual(candidates(report, SHA), ['https://www.ermao.net/blog/new/'])
        route['http_status'] = 503
        self.assertEqual(candidates(report, SHA), [])

    def test_caps_exact_purge_size(self):
        report = {'status': 'pending', 'expected_revision': SHA, 'routes': [
            {'route': f'/post{i}/', 'current': False, 'cf_cache_status': 'HIT'}
            for i in range(51)
        ]}
        self.assertEqual(len(candidates(report, SHA)), 30)


if __name__ == '__main__':
    unittest.main()

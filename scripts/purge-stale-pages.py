"""Invalidate only audited canonical HTML still served from Cloudflare cache."""
import json
import os
import re
import sys
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

HOST = 'https://www.ermao.net'
MAX_URLS = 30


def candidates(report, revision):
    if report.get('status') != 'pending' or report.get('expected_revision') != revision:
        return []
    if not re.fullmatch(r'[a-f0-9]{40}', revision):
        raise ValueError('Invalid release revision')
    return list(dict.fromkeys(
        HOST + entry['route'] for entry in report['routes']
        if entry.get('current') is False
        and (entry.get('http_status', 200) == 200
             or (entry.get('http_status') == 404 and entry.get('fresh_release_verified') is True))
        and entry.get('revision') != revision
        and entry.get('cf_cache_status') in {'HIT', 'STALE', 'UPDATING'}
        and re.fullmatch(r'/(?:[a-z0-9_-]+/)*', entry.get('route', ''))
    ))[:MAX_URLS]


def main():
    lines = [line.removeprefix('CANONICAL_STATUS ') for line in open(sys.argv[1], encoding='utf-8')
             if line.startswith('CANONICAL_STATUS ')]
    if len(lines) != 1:
        raise ValueError('Expected a single canonical status report')
    urls = candidates(json.loads(lines[0]), os.environ['SOURCE_REVISION'])
    if not urls:
        print('No audited stale HTML was eligible for purge.')
        return 0
    zone = os.getenv('CF_PAGES_PURGE_ZONE_ID', '')
    token = os.getenv('CF_PAGES_PURGE_TOKEN', '')
    if not token or not re.fullmatch(r'[a-f0-9]{32}', zone):
        print('::warning::Exact HTML purge is not configured; use the listed canonical routes for manual validation.')
        return 0
    request = Request(f'https://api.cloudflare.com/client/v4/zones/{zone}/purge_cache',
                      data=json.dumps({'files': urls}).encode(),
                      headers={'Authorization': f'Bearer {token}', 'Content-Type': 'application/json'},
                      method='POST')
    try:
        with urlopen(request, timeout=15) as response:
            if json.load(response).get('success') is not True:
                raise ValueError('Cache purge was not accepted')
    except (HTTPError, URLError, TimeoutError, ValueError) as error:
        print(f'::warning::Exact HTML purge not verified ({type(error).__name__}); production was not rolled back.')
        return 0
    print(f'Cloudflare accepted exact HTML purge for {len(urls)} URLs. Rechecking canonical URLs.')
    return 10


if __name__ == '__main__':
    sys.exit(main())

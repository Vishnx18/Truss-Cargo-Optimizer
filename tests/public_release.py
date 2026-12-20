"""Check the recorded release in a clean browser context with no Vercel session."""
import hashlib
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

manifest = json.loads(Path('release.json').read_text())
url = 'https://truss-cargo-optimizer.vercel.app/'
assert manifest['url'] == url
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    context = browser.new_context(viewport={'width':390,'height':844})
    assert not context.cookies()
    page=context.new_page()
    response=page.goto(url+'#cargo')
    assert response.status==200 and page.url==url+'#cargo'
    assert hashlib.sha256(response.body()).hexdigest()==manifest['sha256']
    page.wait_for_selector('#study[open]',timeout=5000)
    assert '7.2495' in page.inner_text('#limit')
    page.click('#replay')
    assert '34.984 MPa' in page.inner_text('#detail')
    print('Public production digest, signed-out mobile cargo selection and stress replay passed.')
    browser.close()

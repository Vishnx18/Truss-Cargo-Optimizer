"""Run after npm run build, with Playwright and Chromium available."""
from pathlib import Path
import json
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page(viewport={'width':1440,'height':900})
    errors = []
    page.on('pageerror',lambda exc: errors.append(str(exc)))
    page.goto(Path('dist/Truss-Cargo-Optimizer.html').resolve().as_uri())
    page.wait_for_selector('#metrics strong',timeout=4000)
    page.wait_for_timeout(250)
    page.screenshot(path='assets/solver.png',full_page=True)
    before = page.locator('canvas').screenshot()
    page.mouse.move(425,340)
    page.mouse.down()
    page.mouse.move(530,395,steps=10)
    page.mouse.up()
    assert before != page.locator('canvas').screenshot()
    page.locator('#example').select_option(index=2)
    assert '0.1' in page.locator('#metrics').inner_text()
    page.locator('#load').press('End')
    assert '0.2' in page.locator('#metrics').inner_text()
    for key in ['json','csv','nodal']:
        with page.expect_download() as item:
            page.click('#'+key)
        content = item.value.path().read_text()
        if key == 'json':
            assert json.loads(content)['result']['members'][0]['force']==20000
        else:
            assert len(content.splitlines()) == (2 if key=='csv' else 3)
    page.click('#edit')
    data=json.loads(page.locator('textarea').input_value())
    data['fixed'].pop()
    page.fill('textarea',json.dumps(data))
    page.click('#apply')
    assert 'Singular' in page.inner_text('#error')
    page.fill('textarea',Path('examples/pyramid.json').read_text())
    page.click('#apply')
    assert '0.27557' in page.inner_text('#metrics')
    page.set_viewport_size({'width':390,'height':844})
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    page.click("#cargo")
    assert "7.2495" in page.inner_text("#limit")
    page.locator("#budget").press("Home")
    assert "Beyond" in page.inner_text("#limit")
    page.click("#cross")
    assert "32.5 MPa" in page.inner_text("#detail")
    page.set_viewport_size({"width":1440,"height":900})
    page.click("#cargo")
    page.locator("#budget").press("End")
    assert "Within" in page.inner_text("#limit")
    page.screenshot(path="assets/cargo.png",full_page=True)
    with page.expect_download() as item:
        page.click("#saveStudy")
    assert len(json.loads(item.value.path().read_text())["ranges"])==90
    page.click("#replay")
    assert "peak allocation" in page.inner_text("#name")
    assert not errors,errors
    browser.close()
    print('PASS: offline build, camera, model switching, load, 3 downloads, singular rejection, edit, mobile width')

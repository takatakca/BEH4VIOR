"""Manual regression check after npm run build:offline.
Run with Python Playwright and its Firefox installed. Uses only local, synthetic fixtures.
"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class LocalFiles(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


def check(page, base, mode, language):
    page.goto(base + '?mode=' + mode)
    page.select_option('#lang', language)
    assert page.locator('html').get_attribute('lang').split('-')[0] == language
    assert page.locator('#mode').input_value() == mode
    buttons = page.locator('#goals-editor button.choice')
    assert buttons.count() == (9 if mode == 'three' else 11)
    widths = page.evaluate("""() => {
      const box = document.querySelector('#mode').getBoundingClientRect();
      return [innerWidth, document.documentElement.scrollWidth, document.body.scrollWidth,
              box.left, box.right];
    }""")
    print(mode, language, widths, flush=True)
    width, root, body, left, right = widths
    assert width == 390 and max(root, body) <= width and 0 <= left < right <= width
    buttons.first.click()
    assert buttons.first.evaluate("b => b === document.activeElement")
    page.keyboard.press('Tab')
    next_button = buttons.nth(1)
    for key in ['Enter', 'Space']:
        for pressed in ['true', 'false']:
            page.keyboard.press(key)
            assert next_button.get_attribute('aria-pressed') == pressed
            assert next_button.evaluate("b => b === document.activeElement && b.matches(':focus-visible')")
    page.emulate_media(media='print')
    assert page.locator('.paper .panel').count() == 4
    assert not page.locator('footer.legal').is_visible()
    page.emulate_media(media='screen')
    # Only this temporary Firefox profile and the invented worksheet are used.
    page.evaluate("localStorage.removeItem('beh4vior:foldable:v1:' + document.getElementById('day').value)")


def run():
    handler = partial(LocalFiles, directory=str(ROOT / 'app'))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as httpd, sync_playwright() as pw:
        Thread(target=httpd.serve_forever, daemon=True).start()
        browser = pw.firefox.launch(headless=True)
        print('Firefox', browser.version, flush=True)
        page = browser.new_page(viewport={'width': 390, 'height': 844})
        page.set_default_timeout(12000)
        for base in [f'http://127.0.0.1:{httpd.server_port}/foldable.html',
                     (ROOT / 'dist/BEH4VIOR-Fourfold-Offline.html').as_uri()]:
            print(base.split(':')[0], flush=True)
            for mode in ['three', 'four']:
                for lang in ['fr', 'en', 'es']:
                    check(page, base, mode, lang)
        browser.close()
        httpd.shutdown()
        print('PASS 12/12')


if __name__ == '__main__':
    run()

"""Run against the local Expo web export. Only fictional data is used."""
import os
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
    for width, height in [(320, 640), (390, 844), (430, 932)]:
        page = browser.new_page(viewport={"width": width, "height": height})
        page.set_default_timeout(5000)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto("http://127.0.0.1:8079")

        def tap(name):
            page.get_by_text(name, exact=True).first.click()

        def check(name):
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            if os.getenv("CAPTURES"):
                page.screenshot(path=f"{os.environ['CAPTURES']}/{name}-{width}.png")

        tap("Explore My Teeth")
        check("adult")
        page.get_by_label("FDI 24", exact=True).click()
        expect(page.get_by_text("Distal surface (D)")).to_be_visible()
        tap("Lower")
        expect(page.get_by_text("Distal surface (D)")).to_have_count(0)
        page.get_by_label("FDI 36", exact=True).click()
        expect(page.get_by_text("Sealant · Performed")).to_be_visible()
        tap("Settings")
        tap("Leo · Child")
        tap("العربية")
        tap("أسناني")
        expect(page.get_by_label("FDI 55", exact=True)).to_be_visible()
        expect(page.get_by_text("Maya", exact=False)).to_have_count(0)
        check("child")
        tap("إنهاء العرض")
        tap("Français")
        page.get_by_label("Mode sombre").first.click()
        tap("Explorer mes dents")
        expect(page.get_by_text("Maya", exact=False)).to_be_visible()
        check("french")
        assert not errors, errors
        print(width, height, "OK")
        page.close()
    browser.close()

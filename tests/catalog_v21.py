"""Run on an isolated dev server with LOCAL_TEST_PASSWORD. No database writes."""
from pathlib import Path
from tempfile import TemporaryDirectory
import os
from openpyxl import Workbook
from playwright.sync_api import sync_playwright, expect


with TemporaryDirectory() as tmp, sync_playwright() as playwright:
    path = Path(tmp) / "draft.xlsx"
    book = Workbook()
    sheet = book.active
    sheet.title = "Products"
    sheet.append(["sku", "slug", "category", "en_name", "zh_name", "images", "specs"]
                 + ["unused" + str(i) for i in range(19)] + ["zhFeatures", "enService"])
    sheet.append(["TEST-21", "test-21", "outerwear", "Coat", "大衣", "/images/sg-oc-001/01.webp",
                  "起订量|面议|MOQ|Negotiable"] + [""] * 19 + ["插肩袖", "OEM"])
    book.save(path)
    browser = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
    tab = browser.new_page(viewport={"width": 390, "height": 844})
    tab.goto("http://127.0.0.1:3411/zh/admin")
    tab.locator("input[type=password]").fill(os.environ["LOCAL_TEST_PASSWORD"])
    tab.get_by_role("button", name="进入后台").click()
    tab.locator('input[accept=".xlsx"]').set_input_files(path)
    tab.get_by_role("button", name="载入", exact=True).click()
    expect(tab.get_by_label("款号 SKU")).to_have_value("TEST-21")
    values = tab.locator("form input, form textarea").evaluate_all("(els) => els.map(e => e.value)")
    for value in ["Coat", "大衣", "面议", "Negotiable", "插肩袖", "OEM"]:
        assert value in values
    browser.close()

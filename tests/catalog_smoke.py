# Only run against an isolated local fixture.
from playwright.sync_api import sync_playwright, expect
from pathlib import Path
import os
assets = Path(os.environ['COAT_IMAGES'])
workbook = Path(os.environ['COAT_XLSX'])
assert len(list(assets.glob('*.png'))) == 10
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
    t = b.new_page()
    t.set_default_timeout(40000)
    t.on('pageerror', lambda e: print('page error', str(e)[:180]))
    url = 'http://127.0.0.1:3411'
    api = url + '/api/admin/products'
    h = {'x-admin-password': os.environ['LOCAL_TEST_PASSWORD']}

    def btn(n):
        return t.get_by_role('button', name=n, exact=True)

    def click(n):
        btn(n).click()

    def login():
        t.goto(url + '/zh/admin', wait_until='networkidle')
        t.locator('input[type=password]').fill(os.environ['LOCAL_TEST_PASSWORD'])
        click('进入后台')
        t.locator('input[accept=".xlsx"]').wait_for()

    def items():
        return t.request.get(api, headers=h).json()['items']

    def save(n):
        with t.expect_response(lambda r: r.url == api and r.request.method in ['PUT', 'POST', 'PATCH']) as w:
            click(n)
        r = w.value
        print(n, r.status, r.text()[:100])
        return r.status
    try:
        login()
        assert not items(), 'Use an empty local test DB'
        assert t.request.get(api).status == 401
        t.locator('input[accept=".xlsx"]').set_input_files(workbook)
        click('载入')
        assert t.get_by_label('款号 SKU').input_value() == 'SG-OC-001'
        assert t.get_by_label('二级分类').input_value() == 'Overcoats'
        print('Excel passed')
        t.locator('input[accept^="image"]').set_input_files(sorted(assets.glob('*.png')))
        t.get_by_text('已上传 10', exact=False).wait_for(timeout=60000)
        print('images passed')
        alt = t.get_by_label('ALT 1', exact=True).input_value()
        assert 'Front' in alt
        btn('设主图').first.click()
        assert t.get_by_label('ALT 2', exact=True).input_value() == alt
        btn('设主图').first.click()
        click('English preview')
        assert 'Herringbone' in t.locator('.catalog h1').inner_text()
        click('关闭预览 ×')
        assert save('保存产品') == 200
        item = items()[0]
        assert len(item['images']) == 10 and (not item['isActive'])
        path = '/products/' + item['slug']
        assert t.request.get(url + '/en' + path).status == 404
        login()
        assert save('设为上架') == 400
        click('编辑')
        z = t.locator('form .lg\\:grid-cols-2 textarea')
        print('zh fields', z.count())
        for i, v in enumerate(['男士深藏青人字纹插肩袖中长款大衣', '深藏青人字纹，插肩袖配宝剑头袖袢。', '双扣后挡风片，后中开衩，全夹里。']):
            z.nth(i).fill(v)
        assert save('更新产品') == 200
        login()
        assert save('设为上架') == 200
        for l in ['en', 'zh']:
            u = b.new_page()
            assert u.goto(url + '/' + l + path).status == 200
            print(l, u.title(), u.locator('h1').inner_text())
            assert u.locator('button[aria-pressed]').count() == 10
            if l == 'en':
                assert 'OEM' in u.title()
            for i in range(10):
                u.locator('button[aria-pressed]').nth(i).click()
                expect(u.locator('a[target="_blank"] img').first).to_have_attribute('src', item['images'][i])
                u.wait_for_function("document.querySelector('a[target=_blank] img').naturalWidth>0")
            if l == 'en':
                u.locator('button[aria-pressed]').first.click()
                assert u.goto(url + '/en/products?category=outerwear&sub=Overcoats').status == 200
                assert u.locator('h3').count() == 1
            u.close()
        login()
        click('复制')
        assert t.get_by_label('款号 SKU').input_value() == ''
        assert save('设为下架') == 200
        assert t.request.get(url + '/en' + path).status == 404
        login()
        from openpyxl import Workbook
        from io import BytesIO
        book = Workbook()
        sheet = book.active
        sheet.title = 'Products'
        sheet.append(['sku', 'slug', 'category', 'sub', 'en_name'])
        for n in ['002', '003', '001']:
            sheet.append(['SG-OC-' + n, 'test-' + n, 'outerwear', 'Overcoats', 'Test coat ' + n])
        buf = BytesIO()
        book.save(buf)
        t.locator('input[accept=".xlsx"]').set_input_files({'name': 'batch.xlsx', 'mimeType': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'buffer': buf.getvalue()})
        click('批量保存为草稿')
        t.get_by_text('保存草稿 2', exact=False).first.wait_for()
        assert len(items()) == 3 and all((not x['isActive'] for x in items()))
        print('Batch + duplicate SKU passed')
        print('PASS')
    finally:
        b.close()

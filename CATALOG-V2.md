# Willsun · V2 预览操作

仅在隔离的 Cloudflare Pages 预览环境测试。确认前台和后台预览项目绑定相同的测试 D1（DB）和专用测试 R2（MEDIA），与生产环境分离。预览域名须匹配 ADMIN_HOST。配置预览专用 ADMIN_PASSWORD 和 NEXT_PUBLIC_SITE_URL，保留现有翻译配置。依赖 next-on-pages 1.x 的请求上下文，切换适配器时同步更新 src/lib/bindings.ts。

空测试库依次执行 migrations/0001、0002、0003。已有前两项的测试副本只执行 0003 一次。旧数据新增的 catalog_json 默认为空对象。绑定空库后显示空列表，不回退到示例数据。没有 DB 时禁写。切换前核对原数据库和 data/products.json，备份并比对在售款数。

## 上架

1. 选择一份或多份 .xlsx。可识别五表版的英文上架文案、中英文参数、定制与询盘、SEO资料和图片ALT。原版没有独立的中文公开文案，中文备注不会自动发布。核实建议款号，补中文名称、简介、详情。成分未知留空。
2. 载入一款，或先批量存为草稿再编辑。批量只新增，不覆盖已有款。失败行留在队列，已经成功的行独立保存。
3. 每款单独上传按 01-、02- 编号的图片。浏览器转 WebP 后逐张上传，首图为主图。URL 模式仍可使用。移除图片不删除存储对象。媒体地址对知道链接的人可见，不放保密资料。
4. 核对 ALT、SKU、二级分类和各语言参数，分别预览。保存下架状态即草稿。刷新后再次打开，确认内容无误再上架。上架前须有真实图片和双语名称、简介、介绍。下架后确认前台详情返回 404。

## 批量工作表

Products 首行为以下字段，每款一行。sku、slug、category 必填。category 选 outerwear、pants、shirts。sub 需与后台选项完全相同。images 和 alt 在单元格内按行对应。

    sku slug category sub zh_name zh_summary zh_overview zh_fabric zh_sizes zh_colors en_name en_summary en_overview en_fabric en_sizes en_colors images alt zhTitle zhMeta enTitle enMeta

该表用于快速建档。完整工艺参数请用单款五表文件。不要同时导入同一款的两种模板。

## 本地回归

tests/catalog_smoke.py 需要 Python Playwright、Chromium 和 openpyxl。仅对 127.0.0.1:3411 的空白隔离测试服务执行，提供与 D1、R2 兼容的测试绑定。普通 next dev 没有绑定时不能保存。设置 LOCAL_TEST_PASSWORD、COAT_XLSX（原五表文件）、COAT_IMAGES（10 张编号 PNG 的目录）及可选 CHROMIUM_PATH。测试会写入草稿并在本地短暂上架。不要转发到正式环境。

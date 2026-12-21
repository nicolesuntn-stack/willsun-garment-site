ALTER TABLE products ADD COLUMN catalog_json TEXT NOT NULL DEFAULT '{}';
CREATE UNIQUE INDEX products_style_no ON products(upper(json_extract(catalog_json,'$.sku')))
WHERE coalesce(json_extract(catalog_json,'$.sku'),'') <> '';

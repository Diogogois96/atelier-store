-- Custom migration: keep updated_at current for every UPDATE, including ones made
-- outside Drizzle (Neon console, Drizzle Studio, raw SQL).
CREATE OR REPLACE FUNCTION set_updated_at() RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE TRIGGER products_set_updated_at
  BEFORE UPDATE ON "products"
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
--> statement-breakpoint
CREATE TRIGGER product_stock_set_updated_at
  BEFORE UPDATE ON "product_stock"
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

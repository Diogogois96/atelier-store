-- Custom migration: keep orders.updated_at current (set_updated_at comes from 0001).
CREATE TRIGGER orders_set_updated_at
  BEFORE UPDATE ON "orders"
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE IF NOT EXISTS tickets (
  id TEXT PRIMARY KEY,
  ticket_number TEXT NOT NULL UNIQUE,
  tenant_name TEXT NOT NULL,
  tenant_email TEXT NOT NULL,
  tenant_phone TEXT NOT NULL,
  property_unit TEXT NOT NULL,
  subject TEXT NOT NULL,
  category TEXT NOT NULL,
  priority TEXT NOT NULL,
  description TEXT NOT NULL,
  access_instructions TEXT,
  permission_to_enter INTEGER NOT NULL,
  attachment_name TEXT,
  attachment_mime_type TEXT,
  attachment_size_bytes INTEGER,
  created_at TEXT NOT NULL
);

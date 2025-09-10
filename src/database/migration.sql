-- Migration script to add roles table and update users table
-- Run this script to update existing database

-- Create roles table
CREATE TABLE IF NOT EXISTS roles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(50) UNIQUE NOT NULL,
    description TEXT,
    permissions JSONB DEFAULT '{}',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Add role_id column to users table if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'users' AND column_name = 'role_id') THEN
        ALTER TABLE users ADD COLUMN role_id UUID REFERENCES roles(id) ON DELETE RESTRICT;
    END IF;
END $$;

-- Create trigger for roles table if it doesn't exist
CREATE TRIGGER update_roles_updated_at BEFORE UPDATE ON roles FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert default roles
INSERT INTO roles (name, description, permissions) VALUES 
('admin', 'System Administrator', '{"users": {"create": true, "read": true, "update": true, "delete": true}, "items": {"create": true, "read": true, "update": true, "delete": true}, "categories": {"create": true, "read": true, "update": true, "delete": true}, "stock": {"create": true, "read": true, "update": true, "delete": true}, "reports": {"create": true, "read": true, "update": true, "delete": true}}'),
('user', 'Regular User', '{"users": {"create": false, "read": true, "update": false, "delete": false}, "items": {"create": true, "read": true, "update": true, "delete": false}, "categories": {"create": true, "read": true, "update": true, "delete": false}, "stock": {"create": true, "read": true, "update": true, "delete": false}, "reports": {"create": false, "read": true, "update": false, "delete": false}}')
ON CONFLICT (name) DO NOTHING;

-- Update existing users to have admin role
UPDATE users 
SET role_id = (SELECT id FROM roles WHERE name = 'admin')
WHERE role = 'admin' AND role_id IS NULL;

-- Update existing users to have user role
UPDATE users 
SET role_id = (SELECT id FROM roles WHERE name = 'user')
WHERE role = 'staff' AND role_id IS NULL;

-- Drop the old role column after migration
DO $$ 
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name = 'users' AND column_name = 'role') THEN
        ALTER TABLE users DROP COLUMN role;
    END IF;
END $$;

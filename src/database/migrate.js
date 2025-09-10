const { query } = require('./connection');

// Migration functions
const migrations = [
  {
    version: '001',
    description: 'Create initial tables',
    up: async () => {
      // This is handled by init.sql, but we can add additional migrations here
      console.log('Initial tables already created via init.sql');
    },
    down: async () => {
      // Rollback logic if needed
      console.log('Rollback not implemented for initial migration');
    }
  }
];

// Run all pending migrations
const runMigrations = async () => {
  try {
    console.log('Running database migrations...');
    
    // Create migrations table if it doesn't exist
    await query(`
      CREATE TABLE IF NOT EXISTS migrations (
        id SERIAL PRIMARY KEY,
        version VARCHAR(10) UNIQUE NOT NULL,
        description TEXT,
        executed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Get executed migrations
    const executedMigrations = await query('SELECT version FROM migrations ORDER BY version');
    const executedVersions = executedMigrations.rows.map(row => row.version);

    // Run pending migrations
    for (const migration of migrations) {
      if (!executedVersions.includes(migration.version)) {
        console.log(`Running migration ${migration.version}: ${migration.description}`);
        await migration.up();
        
        // Record migration as executed
        await query('INSERT INTO migrations (version, description) VALUES ($1, $2)', 
          [migration.version, migration.description]);
        
        console.log(`Migration ${migration.version} completed`);
      }
    }

    console.log('All migrations completed successfully');
  } catch (error) {
    console.error('Migration failed:', error);
    throw error;
  }
};

// Rollback last migration
const rollbackLastMigration = async () => {
  try {
    const lastMigration = await query('SELECT * FROM migrations ORDER BY executed_at DESC LIMIT 1');
    
    if (lastMigration.rows.length === 0) {
      console.log('No migrations to rollback');
      return;
    }

    const migration = lastMigration.rows[0];
    const migrationObj = migrations.find(m => m.version === migration.version);
    
    if (migrationObj && migrationObj.down) {
      console.log(`Rolling back migration ${migration.version}: ${migration.description}`);
      await migrationObj.down();
      
      // Remove migration record
      await query('DELETE FROM migrations WHERE version = $1', [migration.version]);
      
      console.log(`Migration ${migration.version} rolled back successfully`);
    } else {
      console.log(`No rollback available for migration ${migration.version}`);
    }
  } catch (error) {
    console.error('Rollback failed:', error);
    throw error;
  }
};

// Main execution
if (require.main === module) {
  const command = process.argv[2];
  
  if (command === 'up') {
    runMigrations().then(() => process.exit(0)).catch(() => process.exit(1));
  } else if (command === 'down') {
    rollbackLastMigration().then(() => process.exit(0)).catch(() => process.exit(1));
  } else {
    console.log('Usage: node migrate.js [up|down]');
    process.exit(1);
  }
}

module.exports = {
  runMigrations,
  rollbackLastMigration
};

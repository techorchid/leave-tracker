import 'dotenv/config';
import pg from 'pg';

async function main() {
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

  const defaultConfig = {
    leaveTypes: {
      earned: { label: 'Earned Leave', monthlyCredit: 1.25, maxAccumulation: 30, carryForward: true },
      casual: { label: 'Casual Leave', monthlyCredit: 1, maxAccumulation: 12, carryForward: false },
      sick: { label: 'Sick Leave', monthlyCredit: 0.5, maxAccumulation: 6, carryForward: false },
      lwp: { label: 'Leave Without Pay', monthlyCredit: 0, maxAccumulation: null, carryForward: false },
      maternity: { label: 'Maternity Leave', monthlyCredit: 0, totalDays: 182, maxAccumulation: 182, carryForward: false, oneTime: true },
      paternity: { label: 'Paternity Leave', monthlyCredit: 0, totalDays: 15, maxAccumulation: 15, carryForward: false, oneTime: true },
    },
    workingDays: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
    holidays: [],
  };

  await pool.query(
    `INSERT INTO "Config" (id, data) VALUES ('default', $1::jsonb) ON CONFLICT (id) DO UPDATE SET data = $1::jsonb`,
    [JSON.stringify(defaultConfig)]
  );
  console.log('Default config seeded.');

  const result = await pool.query('SELECT COUNT(*) as count FROM "Employee"');
  const count = parseInt(result.rows[0].count);

  if (count === 0) {
    await pool.query(
      `INSERT INTO "Employee" (id, name, email, password, department, role, "joiningDate", "isActive", "createdAt")
       VALUES ($1, $2, $3, $4, $5, $6, $7::date, true, NOW())`,
      ['admin-001', 'Admin User', 'admin@company.com', 'admin123', 'Management', 'admin', '2024-01-01']
    );
    console.log('Admin user created: admin@company.com / admin123');
  } else {
    console.log(`${count} employees already exist, skipping employee seed.`);
  }

  await pool.end();
}

main().catch(console.error);

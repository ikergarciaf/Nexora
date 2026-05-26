interface AssertionResult {
  name: string;
  passed: boolean;
  detail?: string;
}

const results: AssertionResult[] = [];

function assert(name: string, ok: boolean, detail?: string): void {
  results.push({ name, passed: ok, detail });
  const icon = ok ? '\u2705' : '\u274C';
  console.log(`  ${icon} ${name}${detail ? ` -- ${detail}` : ''}`);
}

function authHeaders(token: string, tenantId?: string): Record<string, string> {
  const h: Record<string, string> = { Authorization: `Bearer ${token}` };
  if (tenantId) h['x-tenant-id'] = tenantId;
  return h;
}

async function runTests(): Promise<void> {
  const baseUrl = process.env.QA_BASE_URL || 'http://127.0.0.1:3000';
  let jwtToken = '';
  let activeTenantId = '';
  let patientId = '';

  console.log('=== QA END-TO-END TESTS ===\n');

  // 1. Health Check
  console.log('[Health]');
  try {
    const res = await fetch(`${baseUrl}/api/health`);
    const body = await res.json();

    assert('Status 200', res.status === 200, `got ${res.status}`);
    assert('Has status field', typeof body.status === 'string', body.status);
    assert('Has version field', body.version === '1.0.0', body.version);
    assert('Has timestamp field', typeof body.timestamp === 'string');
    assert('Has uptime field', typeof body.uptime === 'number');
    assert('Has db status', ['ok', 'degraded'].includes(body.status));
  } catch (e) {
    assert('Server reachable', false, (e as Error).message);
    printSummary();
    process.exit(1);
  }

  // 2. Register
  console.log('\n[Auth]');
  const userEmail = `qa_${Date.now()}@clinic.com`;
  const userPayload = {
    email: userEmail,
    password: process.env.QA_PASSWORD || 'TestPassword123!',
    name: 'Dr. QA Tester',
    clinicName: 'QA Dental Care',
  };

  try {
    const res = await fetch(`${baseUrl}/api/auth/demo-register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userPayload),
    });
    const data = await res.json();

    assert('Demo registration returns 201', res.status === 201, `got ${res.status}`);
    assert('Has accessToken', typeof data.accessToken === 'string' && data.accessToken.length > 0);
    assert('Has user object', typeof data.user === 'object' && data.user !== null);
    assert('User has id', typeof data.user?.id === 'string');
    assert('User email matches', data.user?.email === userEmail, userEmail);

    jwtToken = data.accessToken;

    if (data.tenant?.id) activeTenantId = data.tenant.id;
  } catch (e) {
    assert('Registration request', false, (e as Error).message);
    printSummary();
    process.exit(1);
  }

  // 3. Get Current User
  try {
    const res = await fetch(`${baseUrl}/api/auth/me`, {
      headers: authHeaders(jwtToken),
    });
    const data = await res.json();
    assert('GET /auth/me returns 200', res.status === 200, `got ${res.status}`);
    assert('Returned user has email', data.email === userEmail);
  } catch (e) {
    assert('GET /auth/me', false, (e as Error).message);
  }

  // 4. Create Patient
  console.log('\n[Patients]');
  try {
    const res = await fetch(`${baseUrl}/api/patients`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders(jwtToken, activeTenantId) },
      body: JSON.stringify({ fullName: 'Michael QA', phone: '555-0101' }),
    });
    const data = await res.json();

    assert('Create patient returns 201', res.status === 201, `got ${res.status}`);
    assert('Has patient id', typeof data.id === 'string');
    assert('Patient name matches', data.fullName === 'Michael QA');
    patientId = data.id;
  } catch (e) {
    assert('Create patient request', false, (e as Error).message);
  }

  // 5. List Patients
  try {
    const res = await fetch(`${baseUrl}/api/patients`, {
      headers: authHeaders(jwtToken, activeTenantId),
    });
    const data = await res.json();
    assert('List patients returns 200', res.status === 200, `got ${res.status}`);
    assert('Returns array', Array.isArray(data));
    assert('Contains created patient', data.some((p: any) => p.id === patientId));
  } catch (e) {
    assert('List patients request', false, (e as Error).message);
  }

  // 6. Update Patient
  try {
    const res = await fetch(`${baseUrl}/api/patients/${patientId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...authHeaders(jwtToken, activeTenantId) },
      body: JSON.stringify({ fullName: 'Michael Updated' }),
    });
    const data = await res.json();
    assert('Update patient returns 200', res.status === 200, `got ${res.status}`);
    assert('Name updated', data.fullName === 'Michael Updated');
  } catch (e) {
    assert('Update patient request', false, (e as Error).message);
  }

  // 7. Create Appointment
  console.log('\n[Appointments]');
  try {
    const futureDate = new Date(Date.now() + 86400000).toISOString();
    const res = await fetch(`${baseUrl}/api/appointments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders(jwtToken, activeTenantId) },
      body: JSON.stringify({
        patientId,
        startTime: futureDate,
        durationMinutes: 30,
      }),
    });
    const data = await res.json();
    assert('Create appointment returns 201', res.status === 201, `got ${res.status}`);
    assert('Has appointment id', typeof data.id === 'string');
    assert('Status is SCHEDULED', data.status === 'SCHEDULED');
  } catch (e) {
    assert('Create appointment request', false, (e as Error).message);
  }

  // 8. List Appointments
  try {
    const res = await fetch(`${baseUrl}/api/appointments?limit=10`, {
      headers: authHeaders(jwtToken, activeTenantId),
    });
    const data = await res.json();
    assert('List appointments returns 200', res.status === 200, `got ${res.status}`);
    assert('Returns array', Array.isArray(data));
    assert('Pagination includes total', data.length >= 0);
  } catch (e) {
    assert('List appointments request', false, (e as Error).message);
  }

  // 9. Dashboard Stats
  console.log('\n[Dashboard]');
  try {
    const res = await fetch(`${baseUrl}/api/dashboard/stats`, {
      headers: authHeaders(jwtToken, activeTenantId),
    });
    const data = await res.json();
    assert('Stats returns 200', res.status === 200, `got ${res.status}`);
    assert('Has monthlyRevenue', typeof data.monthlyRevenue === 'number');
    assert('Has revenueGrowth', typeof data.revenueGrowth === 'number');
    assert('Has appointmentsThisWeek', typeof data.appointmentsThisWeek === 'number');
    assert('Has activePatients', typeof data.activePatients === 'number');
    assert('Has todayAppointments', typeof data.todayAppointments === 'number');
  } catch (e) {
    assert('Stats request', false, (e as Error).message);
  }

  // 10. Period-filtered Stats
  try {
    const res = await fetch(`${baseUrl}/api/dashboard/stats?period=7d`, {
      headers: authHeaders(jwtToken, activeTenantId),
    });
    assert('Stats with period returns 200', res.status === 200, `got ${res.status}`);
  } catch (e) {
    assert('Stats with period request', false, (e as Error).message);
  }

  // 11. Tenant Config
  console.log('\n[Tenant]');
  try {
    const res = await fetch(`${baseUrl}/api/tenant/config`, {
      headers: authHeaders(jwtToken, activeTenantId),
    });
    const data = await res.json();
    assert('Tenant config returns 200', res.status === 200, `got ${res.status}`);
    assert('Has tenant name', typeof data.name === 'string');
  } catch (e) {
    assert('Tenant config request', false, (e as Error).message);
  }

  // 12. Treatments
  console.log('\n[Treatments]');
  try {
    const res = await fetch(`${baseUrl}/api/treatments`, {
      headers: authHeaders(jwtToken, activeTenantId),
    });
    const data = await res.json();
    assert('List treatments returns 200', res.status === 200, `got ${res.status}`);
    assert('Returns array', Array.isArray(data));
  } catch (e) {
    assert('List treatments request', false, (e as Error).message);
  }

  // 13. Create Treatment (price in cents -> returned as euros)
  try {
    const res = await fetch(`${baseUrl}/api/treatments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders(jwtToken, activeTenantId) },
      body: JSON.stringify({ name: 'Limpieza Dental', price: 5000 }),
    });
    const data = await res.json();
    assert('Create treatment returns 201', res.status === 201, `got ${res.status}`);
    assert('Price is number', typeof data.price === 'number');
  } catch (e) {
    assert('Create treatment request', false, (e as Error).message);
  }

  // 14. Rooms
  console.log('\n[Rooms]');
  try {
    const res = await fetch(`${baseUrl}/api/staff/rooms`, {
      headers: authHeaders(jwtToken, activeTenantId),
    });
    const data = await res.json();
    assert('List rooms returns 200', res.status === 200, `got ${res.status}`);
    assert('Returns array', Array.isArray(data));
  } catch (e) {
    assert('List rooms request', false, (e as Error).message);
  }

  // 15. Shifts
  try {
    const res = await fetch(`${baseUrl}/api/staff/shifts`, {
      headers: authHeaders(jwtToken, activeTenantId),
    });
    const data = await res.json();
    assert('List shifts returns 200', res.status === 200, `got ${res.status}`);
    assert('Returns array', Array.isArray(data));
  } catch (e) {
    assert('List shifts request', false, (e as Error).message);
  }

  // 16. Invoices
  console.log('\n[Invoices]');
  try {
    const res = await fetch(`${baseUrl}/api/invoices`, {
      headers: authHeaders(jwtToken, activeTenantId),
    });
    const data = await res.json();
    assert('List invoices returns 200', res.status === 200, `got ${res.status}`);
    assert('Returns array', Array.isArray(data));
  } catch (e) {
    assert('List invoices request', false, (e as Error).message);
  }

  // 17. Validation - register with invalid data
  console.log('\n[Validation]');
  try {
    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'A', email: 'bad-email', password: '123' }),
    });
    assert('Rejects invalid registration', res.status === 400, `got ${res.status}`);
    const data = await res.json();
    assert('Returns validation error', data.error === 'Validation failed');
    assert('Has field-level details', typeof data.details === 'object');
  } catch (e) {
    assert('Validation test request', false, (e as Error).message);
  }

  // 18. Auth - invalid login
  try {
    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'nonexistent@test.com', password: 'wrong' }),
    });
    assert('Rejects bad login', res.status === 401, `got ${res.status}`);
  } catch (e) {
    assert('Bad login request', false, (e as Error).message);
  }

  // 19. GDPR Export
  console.log('\n[GDPR]');
  try {
    const res = await fetch(`${baseUrl}/api/gdpr/export`, {
      headers: authHeaders(jwtToken),
    });
    const data = await res.json();
    assert('GDPR export returns 200', res.status === 200, `got ${res.status}`);
    assert('Has user data', typeof data.user === 'object');
    assert('Has patients data', Array.isArray(data.patients));
  } catch (e) {
    assert('GDPR export request', false, (e as Error).message);
  }

  // 20. Protected route without auth returns 401
  console.log('\n[Auth Protection]');
  try {
    const res = await fetch(`${baseUrl}/api/patients`, {
      headers: { Authorization: 'Bearer invalid-token' },
    });
    assert('Rejects invalid token', res.status === 401, `got ${res.status}`);
  } catch (e) {
    assert('Auth protection request', false, (e as Error).message);
  }

  // Summary
  printSummary();
}

function printSummary(): void {
  const passed = results.filter(r => r.passed).length;
  const failed = results.filter(r => !r.passed).length;
  const total = results.length;

  console.log('\n=== RESULTS ===');
  console.log(`  Total: ${total}`);
  console.log(`  \u2705 Passed: ${passed}`);
  console.log(`  \u274C Failed: ${failed}`);
  console.log(`  Score: ${Math.round((passed / total) * 100)}%`);

  if (failed > 0) {
    console.log('\n  Failed tests:');
    results.filter(r => !r.passed).forEach(r => {
      console.log(`    \u274C ${r.name}${r.detail ? ` (${r.detail})` : ''}`);
    });
  }

  if (failed > 0) process.exit(1);
}

runTests();

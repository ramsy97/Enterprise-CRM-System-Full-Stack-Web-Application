/**
 * Nexus CRM - Database Seed
 * Creates realistic Indonesian B2B enterprise data demonstrating the complete
 * workflow: Campaign -> Lead -> Conversion -> Opportunity -> Quotation ->
 * Approval -> Won -> Ticket -> Resolution.
 */
import {
  PrismaClient,
  Prisma,
  QuotationStatus,
} from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const DEMO_PASSWORD = 'Password123!';

// Permission matrix: module -> actions granted to each role
const MODULES = [
  'dashboard',
  'customers',
  'contacts',
  'leads',
  'opportunities',
  'quotations',
  'products',
  'activities',
  'campaigns',
  'tickets',
  'reports',
  'users',
  'roles',
  'departments',
  'audit-logs',
  'lead-sources',
] as const;

const ALL_ACTIONS = ['VIEW', 'CREATE', 'UPDATE', 'DELETE', 'APPROVE', 'EXPORT', 'ASSIGN'] as const;

type RoleMatrix = Partial<Record<(typeof MODULES)[number], string[]>>;

const ROLE_PERMISSIONS: Record<string, RoleMatrix> = {
  SUPER_ADMIN: Object.fromEntries(MODULES.map((m) => [m, [...ALL_ACTIONS]])),
  SALES_MANAGER: {
    dashboard: ['VIEW'],
    customers: ['VIEW', 'CREATE', 'UPDATE', 'EXPORT'],
    contacts: ['VIEW', 'CREATE', 'UPDATE', 'DELETE'],
    leads: ['VIEW', 'CREATE', 'UPDATE', 'DELETE', 'ASSIGN', 'EXPORT'],
    opportunities: ['VIEW', 'CREATE', 'UPDATE', 'DELETE', 'EXPORT'],
    quotations: ['VIEW', 'CREATE', 'UPDATE', 'APPROVE', 'EXPORT'],
    products: ['VIEW'],
    activities: ['VIEW', 'CREATE', 'UPDATE', 'DELETE'],
    campaigns: ['VIEW'],
    tickets: ['VIEW'],
    reports: ['VIEW', 'EXPORT'],
  },
  SALES: {
    dashboard: ['VIEW'],
    customers: ['VIEW', 'CREATE', 'UPDATE'],
    contacts: ['VIEW', 'CREATE', 'UPDATE'],
    leads: ['VIEW', 'CREATE', 'UPDATE', 'ASSIGN'],
    opportunities: ['VIEW', 'CREATE', 'UPDATE'],
    quotations: ['VIEW', 'CREATE', 'UPDATE', 'EXPORT'],
    products: ['VIEW'],
    activities: ['VIEW', 'CREATE', 'UPDATE'],
    tickets: ['VIEW'],
    reports: ['VIEW', 'EXPORT'],
  },
  MARKETING: {
    dashboard: ['VIEW'],
    customers: ['VIEW'],
    leads: ['VIEW', 'CREATE', 'UPDATE', 'EXPORT'],
    campaigns: ['VIEW', 'CREATE', 'UPDATE', 'DELETE', 'EXPORT'],
    'lead-sources': ['VIEW', 'CREATE', 'UPDATE', 'DELETE'],
    activities: ['VIEW', 'CREATE'],
    reports: ['VIEW', 'EXPORT'],
  },
  CUSTOMER_SERVICE: {
    dashboard: ['VIEW'],
    customers: ['VIEW', 'CREATE', 'UPDATE'],
    contacts: ['VIEW', 'CREATE', 'UPDATE'],
    tickets: ['VIEW', 'CREATE', 'UPDATE', 'ASSIGN'],
    activities: ['VIEW', 'CREATE', 'UPDATE'],
    products: ['VIEW'],
    reports: ['VIEW', 'EXPORT'],
  },
  MANAGEMENT: {
    dashboard: ['VIEW'],
    customers: ['VIEW', 'EXPORT'],
    leads: ['VIEW', 'EXPORT'],
    opportunities: ['VIEW', 'EXPORT'],
    quotations: ['VIEW', 'EXPORT'],
    tickets: ['VIEW', 'EXPORT'],
    campaigns: ['VIEW', 'EXPORT'],
    activities: ['VIEW'],
    products: ['VIEW'],
    reports: ['VIEW', 'EXPORT'],
    'audit-logs': ['VIEW'],
  },
};

async function main() {
  console.log('Seeding Nexus CRM database...');
  console.log('Cleaning existing data...');
  await prisma.$transaction([
    prisma.auditLog.deleteMany(),
    prisma.notification.deleteMany(),
    prisma.timelineItem.deleteMany(),
    prisma.ticketComment.deleteMany(),
    prisma.activity.deleteMany(),
    prisma.quotationApproval.deleteMany(),
    prisma.quotationItem.deleteMany(),
    prisma.quotation.deleteMany(),
    prisma.opportunityStageHistory.deleteMany(),
    prisma.opportunity.deleteMany(),
    prisma.contact.deleteMany(),
    prisma.lead.deleteMany(),
    prisma.customer.deleteMany(),
    prisma.campaign.deleteMany(),
    prisma.leadSource.deleteMany(),
    prisma.product.deleteMany(),
    prisma.refreshToken.deleteMany(),
    prisma.user.deleteMany(),
    prisma.department.deleteMany(),
    prisma.role.deleteMany(),
    prisma.permission.deleteMany(),
    prisma.systemSetting.deleteMany(),
  ]);

  // ---------- Roles & Permissions ----------
  console.log('Creating roles and permissions...');
  const permissionCache = new Map<string, { id: string }>();
  for (const module of MODULES) {
    for (const action of ALL_ACTIONS) {
      const permission = await prisma.permission.create({
        data: { module, action },
      });
      permissionCache.set(`${module}:${action}`, permission);
    }
  }

  const roles: Record<string, { id: string }> = {};
  for (const roleName of [
    'SUPER_ADMIN',
    'SALES_MANAGER',
    'SALES',
    'MARKETING',
    'CUSTOMER_SERVICE',
    'MANAGEMENT',
  ]) {
    const matrix = ROLE_PERMISSIONS[roleName];
    const connect = Object.entries(matrix).flatMap(([module, actions]) =>
      (actions as string[]).map((action) => ({
        id: permissionCache.get(`${module}:${action}`)!.id,
      })),
    );
    roles[roleName] = await prisma.role.create({
      data: {
        name: roleName as never,
        description: `${roleName.replace(/_/g, ' ')} role`,
        permissions: { connect: connect },
      },
    });
  }

  // ---------- Departments ----------
  console.log('Creating departments...');
  const departments: Record<string, { id: string }> = {};
  for (const name of [
    'SALES',
    'MARKETING',
    'CUSTOMER_SERVICE',
    'MANAGEMENT',
    'ADMINISTRATION',
  ]) {
    departments[name] = await prisma.department.create({
      data: { name, description: `${name.replace(/_/g, ' ')} department` },
    });
  }

  // ---------- Users ----------
  console.log('Creating users...');
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);

  async function createUser(
    email: string,
    firstName: string,
    lastName: string,
    roleName: string,
    departmentName: string,
    phone?: string,
  ) {
    return prisma.user.create({
      data: {
        email,
        password: passwordHash,
        firstName,
        lastName,
        phone,
        roleId: roles[roleName].id,
        departmentId: departments[departmentName].id,
        isActive: true,
      },
    });
  }

  const admin = await createUser('admin@example.com', 'System', 'Administrator', 'SUPER_ADMIN', 'ADMINISTRATION');
  const salesManager = await createUser('salesmanager@example.com', 'Budi', 'Santoso', 'SALES_MANAGER', 'SALES', '+62811-1000-001');
  const sales1 = await createUser('sales@example.com', 'Ramy', 'Hakim', 'SALES', 'SALES', '+62811-1000-002');
  const sales2 = await createUser('sales2@example.com', 'Dian', 'Purnama', 'SALES', 'SALES', '+62811-1000-003');
  const marketing = await createUser('marketing@example.com', 'Sari', 'Dewi', 'MARKETING', 'MARKETING', '+62811-1000-004');
  const support = await createUser('support@example.com', 'Agus', 'Pratama', 'CUSTOMER_SERVICE', 'CUSTOMER_SERVICE', '+62811-1000-005');
  const support2 = await createUser('support2@example.com', 'Lina', 'Ningsih', 'CUSTOMER_SERVICE', 'CUSTOMER_SERVICE', '+62811-1000-006');
  const management = await createUser('management@example.com', 'Hendra', 'Wijaya', 'MANAGEMENT', 'MANAGEMENT');

  // ---------- System settings ----------
  await prisma.systemSetting.create({
    data: {
      key: 'quotation_discount_approval_threshold',
      value: { percent: 10 },
    },
  });

  // ---------- Lead sources ----------
  console.log('Creating lead sources and campaigns...');
  const sourceNames = [
    'Website',
    'Instagram',
    'Facebook',
    'WhatsApp',
    'Event',
    'Referral',
    'Advertisement',
    'Manual',
  ];
  const sources: Record<string, { id: string }> = {};
  for (const name of sourceNames) {
    sources[name] = await prisma.leadSource.create({
      data: { name, description: `Leads generated from ${name}` },
    });
  }

  // ---------- Campaigns ----------
  const now = new Date();
  const monthsAgo = (m: number) => new Date(now.getFullYear(), now.getMonth() - m, 5);
  const monthsAhead = (m: number) => new Date(now.getFullYear(), now.getMonth() + m, 20);

  const campaignData = [
    { name: 'Product Launch 2026', type: 'SOCIAL_MEDIA' as const, budget: 50_000_000, startDate: monthsAgo(2), endDate: monthsAhead(1), target: 500, status: 'ACTIVE' as const, description: 'Multi-channel launch campaign for Nexus CRM 2026 release.' },
    { name: 'ERP Webinar Series', type: 'WEBINAR' as const, budget: 25_000_000, startDate: monthsAgo(4), endDate: monthsAgo(1), target: 300, status: 'COMPLETED' as const, description: 'Monthly webinars about digital transformation for manufacturers.' },
    { name: 'Manufacturing Expo Jakarta', type: 'EVENT' as const, budget: 120_000_000, startDate: monthsAgo(1), endDate: monthsAgo(1), target: 150, status: 'COMPLETED' as const, description: 'Booth and speaking slot at the largest industrial expo.' },
    { name: 'Google Ads - CRM Keywords', type: 'ADVERTISEMENT' as const, budget: 40_000_000, startDate: monthsAgo(3), endDate: monthsAhead(2), target: 400, status: 'ACTIVE' as const, description: 'Search ads targeting CRM-related keywords in Indonesia.' },
    { name: 'Q4 Retention Email Blast', type: 'EMAIL' as const, budget: 10_000_000, startDate: monthsAhead(1), endDate: monthsAhead(2), target: 1000, status: 'PLANNED' as const, description: 'Nurture campaign for existing customer base.' },
  ];
  const campaigns: Record<string, { id: string }> = {};
  for (const c of campaignData) {
    campaigns[c.name] = await prisma.campaign.create({ data: c });
  }

  // ---------- Products ----------
  console.log('Creating products...');
  const productDefs = [
    { productCode: 'PRD-CRM-ENT', name: 'CRM Enterprise', category: 'Software License', unit: 'License', price: 85_000_000, taxRate: 11, description: 'Full enterprise CRM suite with unlimited users, advanced analytics and premium support.' },
    { productCode: 'PRD-CRM-PRO', name: 'CRM Professional', category: 'Software License', unit: 'License', price: 45_000_000, taxRate: 11, description: 'Professional CRM for growing teams with core sales, marketing and service modules.' },
    { productCode: 'PRD-SUP-MOD', name: 'Customer Support Module', category: 'Add-on Module', unit: 'License', price: 18_000_000, taxRate: 11, description: 'Ticketing, SLA management and helpdesk portal add-on.' },
    { productCode: 'PRD-ANA-MOD', name: 'Analytics Module', category: 'Add-on Module', unit: 'License', price: 22_000_000, taxRate: 11, description: 'Advanced BI dashboards, custom reports and forecasting.' },
    { productCode: 'PRD-IMP-SRV', name: 'Implementation Service', category: 'Professional Services', unit: 'Man-day', price: 7_500_000, taxRate: 11, description: 'On-site implementation, data migration and training by certified consultants.' },
    { productCode: 'PRD-SUP-GOLD', name: 'Gold Support Plan', category: 'Support Plan', unit: 'Year', price: 15_000_000, taxRate: 11, description: '24/7 priority support with 2-hour response SLA.' },
  ];
  const products: Record<string, { id: string; price: number; taxRate: number; name: string }> = {};
  for (const p of productDefs) {
    products[p.productCode] = await prisma.product.create({ data: p });
  }

  // ---------- Customers ----------
  console.log('Creating customers, contacts, leads...');
  async function createCustomer(
    seq: number,
    companyName: string,
    data: Omit<Prisma.CustomerUncheckedCreateInput, 'customerCode' | 'companyName'>,
  ) {
    return prisma.customer.create({
      data: {
        customerCode: `CUS-${String(seq).padStart(6, '0')}`,
        companyName,
        ...data,
      },
    });
  }

  const custABC = await createCustomer(1, 'PT ABC Indonesia', {
    customerType: 'ENTERPRISE',
    industry: 'Manufacturing',
    address: 'Jl. Industri Raya No. 12, Kawasan Industri Pulogadung',
    city: 'Jakarta Timur',
    province: 'DKI Jakarta',
    postalCode: '13920',
    phone: '+62-21-4601-234',
    email: 'info@abc-indonesia.co.id',
    website: 'https://www.abc-indonesia.co.id',
    taxId: '01.234.567.8-091.000',
    status: 'ACTIVE',
    revenue: 250_000_000,
    ownerId: sales1.id,
    notes: 'Largest automotive parts manufacturer in Pulogadung. Key strategic account.',
  });
  const custMaju = await createCustomer(2, 'PT Maju Bersama', {
    customerType: 'SMB',
    industry: 'Retail',
    address: 'Jl. Gatot Subroto Kav. 45',
    city: 'Bandung',
    province: 'Jawa Barat',
    postalCode: '40112',
    phone: '+62-22-4211-556',
    email: 'contact@majubersama.co.id',
    website: 'https://majubersama.co.id',
    taxId: '02.345.678.9-431.000',
    status: 'ACTIVE',
    revenue: 85_000_000,
    ownerId: sales2.id,
  });
  const custNusantara = await createCustomer(3, 'PT Nusantara Teknologi', {
    customerType: 'STARTUP',
    industry: 'Technology',
    address: 'Menara Astra Level 25, Jl. Jend. Sudirman Kav. 5-6',
    city: 'Jakarta Pusat',
    province: 'DKI Jakarta',
    postalCode: '10220',
    phone: '+62-21-5089-7788',
    email: 'hello@nusatek.id',
    website: 'https://nusatek.id',
    taxId: '03.456.789.0-052.000',
    status: 'PROSPECT',
    ownerId: sales1.id,
  });
  const custSinar = await createCustomer(4, 'PT Sinar Industri', {
    customerType: 'ENTERPRISE',
    industry: 'Manufacturing',
    address: 'Jl. Cakung Cilincing KM 3.5',
    city: 'Jakarta Utara',
    province: 'DKI Jakarta',
    postalCode: '14130',
    phone: '+62-21-4408-900',
    email: 'corporate@sinarindustri.co.id',
    taxId: '04.567.890.1-211.000',
    status: 'INACTIVE',
    revenue: 120_000_000,
    ownerId: sales2.id,
    notes: 'Contract ended 2025; potential upsell for analytics module.',
  });
  const custBank = await createCustomer(5, 'Bank Central Asia (Subsidiary)', {
    customerType: 'GOVERNMENT',
    industry: 'Finance',
    address: 'Menara BCA, Jl. M.H. Thamrin No. 1',
    city: 'Jakarta Pusat',
    province: 'DKI Jakarta',
    postalCode: '10310',
    phone: '+62-21-2358-8000',
    email: 'vendor@bcafinance.co.id',
    status: 'ACTIVE',
    revenue: 450_000_000,
    ownerId: salesManager.id,
  });

  // ---------- Contacts ----------
  async function createContact(customerId: string, firstName: string, lastName: string, position: string, email: string, phone: string, isPrimary = false) {
    return prisma.contact.create({
      data: { customerId, firstName, lastName, position, email, phone, isPrimary },
    });
  }
  const budiContact = await createContact(custABC.id, 'Budi', 'Raharjo', 'IT Director', 'budi.raharjo@abc-indonesia.co.id', '+62812-8000-111', true);
  await createContact(custABC.id, 'Andi', 'Kurniawan', 'Purchasing Manager', 'andi.k@abc-indonesia.co.id', '+62812-8000-112');
  await createContact(custABC.id, 'Sinta', 'Halim', 'Finance Manager', 'sinta.halim@abc-indonesia.co.id', '+62812-8000-113');
  const sitiContact = await createContact(custMaju.id, 'Siti', 'Wijaya', 'Operations Director', 'siti.wijaya@majubersama.co.id', '+62813-2000-221', true);
  const agusC = await createContact(custNusantara.id, 'Agus', 'Setiawan', 'CTO', 'agus.setiawan@nusatek.id', '+62813-3000-331', true);
  await createContact(custSinar.id, 'Lina', 'Marlina', 'General Manager', 'lina.marlina@sinarindustri.co.id', '+62813-4000-441', true);
  await createContact(custBank.id, 'Kevin', 'Lim', 'Head of IT Procurement', 'kevin.lim@bcafinance.co.id', '+62814-5000-551', true);

  // ---------- Leads ----------
  console.log('Creating leads...');
  async function createLead(seq: number, data: Omit<Prisma.LeadUncheckedCreateInput, 'leadCode'>) {
    return prisma.lead.create({
      data: { leadCode: `LED-${String(seq).padStart(6, '0')}`, ...data },
    });
  }
  const scoreCat = (score: number) => (score >= 61 ? 'HOT' : score >= 31 ? 'WARM' : 'COLD');

  const leadDefs: Array<Omit<Prisma.LeadUncheckedCreateInput, 'leadCode'> & { _seq: number }> = [
    { _seq: 1, firstName: 'Ahmad', lastName: 'Firmansyah', company: 'PT Teknologi Nusantara', email: 'ahmad.f@nusatek.id', phone: '+62813-3000-331', industry: 'Technology', position: 'CTO', sourceId: sources['Website'].id, campaignId: campaigns['Product Launch 2026'].id, ownerId: sales1.id, score: 75, status: 'CONVERTED', convertedAt: monthsAgo(1), notes: 'Requested demo after downloading whitepaper. Strong fit.', convertedCustomerId: custNusantara.id },
    { _seq: 2, firstName: 'Ratna', lastName: 'Sari', company: 'CV Makmur Jaya', email: 'ratna.sari@makmurjaya.co.id', phone: '+62815-6000-661', industry: 'Retail', position: 'Owner', sourceId: sources['Instagram'].id, campaignId: campaigns['Product Launch 2026'].id, ownerId: sales2.id, score: 45, status: 'QUALIFIED', notes: 'Interested in CRM Professional for 3 retail outlets.' },
    { _seq: 3, firstName: 'Joko', lastName: 'Anwar', company: 'PT Logistik Prima', email: 'joko.anwar@logistikprima.co.id', phone: '+62816-7000-771', industry: 'Logistics', position: 'Operations Manager', sourceId: sources['Event'].id, campaignId: campaigns['Manufacturing Expo Jakarta'].id, ownerId: sales1.id, score: 35, status: 'CONTACTED', notes: 'Met at expo booth, follow up with pricing.' },
    { _seq: 4, firstName: 'Maya', lastName: 'Kusuma', company: 'PT Sentosa Abadi', email: 'maya.kusuma@sentosa.co.id', phone: '+62817-8000-881', industry: 'Healthcare', position: 'Admin Manager', sourceId: sources['Facebook'].id, campaignId: campaigns['Google Ads - CRM Keywords'].id, ownerId: sales2.id, score: 20, status: 'NEW' },
    { _seq: 5, firstName: 'Rudi', lastName: 'Hartono', company: 'Warung Digital Sukses', email: 'rudi@wdsukses.id', phone: '+62818-9000-991', industry: 'F&B', position: 'Founder', sourceId: sources['WhatsApp'].id, ownerId: sales1.id, score: 5, status: 'UNQUALIFIED', notes: 'Budget too small for any package. Revisit next year.' },
    { _seq: 6, firstName: 'Dewi', lastName: 'Anggraini', company: 'PT Global Persada', email: 'dewi.anggraini@globalpersada.co.id', phone: '+62819-1100-101', industry: 'Mining', position: 'Procurement Head', sourceId: sources['Referral'].id, campaignId: campaigns['ERP Webinar Series'].id, ownerId: sales2.id, score: 65, status: 'QUALIFIED', notes: 'Referred by PT ABC Indonesia. Attended webinar, requested proposal.' },
    { _seq: 7, firstName: 'Bayu', lastName: 'Nugraha', company: 'PT Aditama Solutions', email: 'bayu.n@aditama.co.id', phone: '+62819-1200-201', industry: 'Consulting', position: 'Managing Partner', sourceId: sources['Advertisement'].id, campaignId: campaigns['Google Ads - CRM Keywords'].id, ownerId: sales1.id, score: 30, status: 'NEW' },
    { _seq: 8, firstName: 'Fitri', lastName: 'Handayani', company: 'PT Cahaya Textile', email: 'fitri.h@cahayatextile.co.id', phone: '+62819-1300-301', industry: 'Manufacturing', position: 'HR & IT Manager', sourceId: sources['Manual'].id, ownerId: sales2.id, score: 55, status: 'CONTACTED', notes: 'Inbound manual entry from trade association directory.' },
  ];
  const createdLeads: Record<number, { id: string }> = {};
  for (const { _seq, ...def } of leadDefs) {
    createdLeads[_seq] = await createLead(_seq, {
      ...def,
      scoreCategory: scoreCat(def.score ?? 0) as never,
    });
  }

  // ---------- Opportunities ----------
  console.log('Creating opportunities with stage history...');
  async function createOpportunity(
    seq: number,
    data: Omit<Prisma.OpportunityUncheckedCreateInput, 'opportunityCode'>,
    history: Array<{ from: string | null; to: string; daysAgo: number; by: string }>,
  ) {
    const opp = await prisma.opportunity.create({
      data: { opportunityCode: `OPP-${String(seq).padStart(6, '0')}`, ...data },
    });
    for (const h of history) {
      await prisma.opportunityStageHistory.create({
        data: {
          opportunityId: opp.id,
          fromStage: h.from as never,
          toStage: h.to as never,
          changedById: h.by,
          createdAt: new Date(Date.now() - h.daysAgo * 24 * 3600 * 1000),
          notes: h.from === null ? 'Opportunity created' : null,
        },
      });
    }
    return opp;
  }

  const d = (days: number) => new Date(Date.now() + days * 24 * 3600 * 1000);
  const ago = (days: number) => new Date(Date.now() - days * 24 * 3600 * 1000);

  // Won deal at PT ABC (full workflow showcase)
  const oppABC = await createOpportunity(1, {
    name: 'CRM Enterprise Implementation',
    customerId: custABC.id,
    contactId: budiContact.id,
    ownerId: sales1.id,
    amount: 250_000_000,
    probability: 100,
    expectedCloseDate: d(-10),
    stage: 'WON',
    source: 'Referral',
    wonAt: ago(10),
    leadId: null,
    notes: 'Full enterprise rollout including support module and implementation services.',
  }, [
    { from: null, to: 'NEW', daysAgo: 90, by: sales1.id },
    { from: 'NEW', to: 'QUALIFICATION', daysAgo: 80, by: sales1.id },
    { from: 'QUALIFICATION', to: 'NEEDS_ANALYSIS', daysAgo: 70, by: sales1.id },
    { from: 'NEEDS_ANALYSIS', to: 'PROPOSAL', daysAgo: 55, by: sales1.id },
    { from: 'PROPOSAL', to: 'NEGOTIATION', daysAgo: 30, by: sales1.id },
    { from: 'NEGOTIATION', to: 'WON', daysAgo: 10, by: sales1.id },
  ]);

  const oppMaju = await createOpportunity(2, {
    name: 'Cloud Migration Phase 1',
    customerId: custMaju.id,
    contactId: sitiContact.id,
    ownerId: sales2.id,
    amount: 350_000_000,
    probability: 30,
    expectedCloseDate: d(30),
    stage: 'QUALIFICATION',
    source: 'Website',
  }, [
    { from: null, to: 'NEW', daysAgo: 20, by: sales2.id },
    { from: 'NEW', to: 'QUALIFICATION', daysAgo: 12, by: sales2.id },
  ]);

  const oppNusa = await createOpportunity(3, {
    name: 'ERP Implementation',
    customerId: custNusantara.id,
    contactId: agusC.id,
    ownerId: sales1.id,
    amount: 500_000_000,
    probability: 10,
    expectedCloseDate: d(45),
    stage: 'NEW',
    source: 'Website',
    leadId: createdLeads[1].id,
  }, [{ from: null, to: 'NEW', daysAgo: 25, by: sales1.id }]);

  const oppBank = await createOpportunity(4, {
    name: 'Security Audit 2026',
    customerId: custBank.id,
    contactId: null,
    ownerId: salesManager.id,
    amount: 1_200_000_000,
    probability: 60,
    expectedCloseDate: d(-3),
    stage: 'PROPOSAL',
    source: 'Event',
    notes: 'Proposal sent; awaiting procurement review.',
  }, [
    { from: null, to: 'NEW', daysAgo: 60, by: salesManager.id },
    { from: 'NEW', to: 'QUALIFICATION', daysAgo: 50, by: salesManager.id },
    { from: 'QUALIFICATION', to: 'NEEDS_ANALYSIS', daysAgo: 40, by: salesManager.id },
    { from: 'NEEDS_ANALYSIS', to: 'PROPOSAL', daysAgo: 25, by: salesManager.id },
  ]);

  const oppSinarLost = await createOpportunity(5, {
    name: 'Analytics Module Upsell',
    customerId: custSinar.id,
    ownerId: sales2.id,
    amount: 220_000_000,
    probability: 0,
    expectedCloseDate: d(-20),
    stage: 'LOST',
    source: 'Manual',
    lostAt: ago(20),
    lossReason: 'Budget frozen due to internal restructuring.',
  }, [
    { from: null, to: 'NEW', daysAgo: 80, by: sales2.id },
    { from: 'NEW', to: 'QUALIFICATION', daysAgo: 60, by: sales2.id },
    { from: 'QUALIFICATION', to: 'NEEDS_ANALYSIS', daysAgo: 45, by: sales2.id },
    { from: 'NEEDS_ANALYSIS', to: 'LOST', daysAgo: 20, by: sales2.id },
  ]);

  const oppNegotiation = await createOpportunity(6, {
    name: 'Licensing Renewal 2026',
    customerId: custABC.id,
    contactId: budiContact.id,
    ownerId: sales1.id,
    amount: 750_000_000,
    probability: 80,
    expectedCloseDate: d(15),
    stage: 'NEGOTIATION',
    source: 'Referral',
  }, [
    { from: null, to: 'NEW', daysAgo: 70, by: sales1.id },
    { from: 'NEW', to: 'QUALIFICATION', daysAgo: 60, by: sales1.id },
    { from: 'QUALIFICATION', to: 'NEEDS_ANALYSIS', daysAgo: 45, by: sales1.id },
    { from: 'NEEDS_ANALYSIS', to: 'PROPOSAL', daysAgo: 30, by: sales1.id },
    { from: 'PROPOSAL', to: 'NEGOTIATION', daysAgo: 14, by: sales1.id },
  ]);

  // ---------- Quotations ----------
  console.log('Creating quotations with items and approvals...');
  function calcItem(quantity: number, unitPrice: number, taxRate: number, discountPercent: number) {
    const subtotal = quantity * unitPrice;
    const discountAmount = subtotal * (discountPercent / 100);
    const afterDiscount = subtotal - discountAmount;
    const taxAmount = afterDiscount * (taxRate / 100);
    return { subtotal, discountAmount, taxAmount, total: afterDiscount + taxAmount };
  }

  async function createQuotation(
    seq: number,
    opts: {
      customerId: string;
      contactId?: string;
      opportunityId?: string;
      ownerId: string;
      status: QuotationStatus;
      discountPercent: number;
      validUntilDays: number;
      paymentTerms: string;
      notes?: string;
      items: Array<{ code: string; quantity: number; discountPercent?: number; description?: string }>;
      approval?: { approverId: string | null; status: 'PENDING' | 'APPROVED' | 'REJECTED'; comments: string; approvedAtOffsetDays?: number };
    },
  ) {
    const productRows = opts.items.map((i) => {
      const p = products[i.code];
      const calc = calcItem(i.quantity, p.price, p.taxRate, i.discountPercent ?? 0);
      return { productId: p.id, description: i.description ?? p.name, quantity: i.quantity, unitPrice: p.price, taxRate: p.taxRate, discountPercent: i.discountPercent ?? 0, ...calc };
    });
    const subtotal = productRows.reduce((s, i) => s + i.subtotal, 0);
    const taxAmount = productRows.reduce((s, i) => s + i.taxAmount, 0);
    const quotationDiscountAmount = subtotal * (opts.discountPercent / 100);
    const grandTotal = subtotal - quotationDiscountAmount + taxAmount;

    const q = await prisma.quotation.create({
      data: {
        quotationNumber: `QUO-${String(seq).padStart(6, '0')}`,
        customerId: opts.customerId,
        contactId: opts.contactId,
        opportunityId: opts.opportunityId,
        ownerId: opts.ownerId,
        status: opts.status,
        subtotal,
        taxAmount,
        discountPercent: opts.discountPercent,
        discountAmount: quotationDiscountAmount,
        grandTotal,
        validUntil: d(opts.validUntilDays),
        paymentTerms: opts.paymentTerms,
        notes: opts.notes,
        items: {
          create: productRows.map((i) => ({
            productId: i.productId,
            description: i.description,
            quantity: i.quantity,
            unitPrice: i.unitPrice,
            taxRate: i.taxRate,
            discountPercent: i.discountPercent,
            discountAmount: Math.round(i.discountAmount),
            subtotal: Math.round(i.subtotal),
            taxAmount: Math.round(i.taxAmount),
            total: Math.round(i.total),
          })),
        },
        approvals: opts.approval
          ? {
              create: {
                approverId: opts.approval.approverId,
                status: opts.approval.status,
                comments: opts.approval.comments,
                approvedAt: opts.approval.approvedAtOffsetDays !== undefined ? ago(opts.approval.approvedAtOffsetDays) : null,
                rejectedAt: opts.approval.status === 'REJECTED' ? ago(5) : null,
              },
            }
          : undefined,
      },
    });

    if (opts.approval?.status === 'APPROVED') {
      await prisma.timelineItem.create({
        data: { type: 'QUOTATION_APPROVED', title: `Quotation ${q.quotationNumber} approved`, module: 'quotations', recordId: q.id, customerId: opts.customerId, quotationId: q.id, opportunityId: opts.opportunityId },
      });
    }
    return q;
  }

  const quo1 = await createQuotation(1, {
    customerId: custABC.id,
    contactId: budiContact.id,
    opportunityId: oppABC.id,
    ownerId: sales1.id,
    status: 'ACCEPTED',
    discountPercent: 5,
    validUntilDays: 30,
    paymentTerms: 'Net 30 days',
    notes: 'Enterprise rollout for 250 users across 3 plants.',
    items: [
      { code: 'PRD-CRM-ENT', quantity: 2 },
      { code: 'PRD-IMP-SRV', quantity: 20 },
      { code: 'PRD-SUP-GOLD', quantity: 1 },
    ],
    approval: { approverId: salesManager.id, status: 'APPROVED', comments: 'Approved - standard discount within limit.', approvedAtOffsetDays: 40 },
  });

  await createQuotation(2, {
    customerId: custBank.id,
    opportunityId: oppBank.id,
    ownerId: salesManager.id,
    status: 'SENT',
    discountPercent: 15,
    validUntilDays: 14,
    paymentTerms: 'Net 45 days',
    notes: 'Security audit engagement, 15% strategic discount applied.',
    items: [
      { code: 'PRD-ANA-MOD', quantity: 1 },
      { code: 'PRD-IMP-SRV', quantity: 30 },
    ],
    approval: { approverId: null, status: 'PENDING', comments: '' },
  });

  await createQuotation(3, {
    customerId: custMaju.id,
    contactId: sitiContact.id,
    opportunityId: oppMaju.id,
    ownerId: sales2.id,
    status: 'REJECTED',
    discountPercent: 25,
    validUntilDays: 20,
    paymentTerms: 'Net 30 days',
    notes: 'Initial aggressive pricing attempt.',
    items: [
      { code: 'PRD-CRM-PRO', quantity: 1 },
      { code: 'PRD-SUP-MOD', quantity: 1 },
    ],
    approval: { approverId: salesManager.id, status: 'REJECTED', comments: 'Discount 25% exceeds policy limit of 10%. Revise pricing.', },
  });

  await createQuotation(4, {
    customerId: custNusantara.id,
    contactId: agusC.id,
    opportunityId: oppNusa.id,
    ownerId: sales1.id,
    status: 'DRAFT',
    discountPercent: 0,
    validUntilDays: 30,
    paymentTerms: 'Net 30 days',
    items: [
      { code: 'PRD-CRM-ENT', quantity: 1 },
      { code: 'PRD-IMP-SRV', quantity: 10 },
    ],
  });

  // ---------- Activities ----------
  console.log('Creating activities...');
  const activityData: Prisma.ActivityUncheckedCreateInput[] = [
    { type: 'CALL', subject: 'Discussed ERP pricing', description: 'Called Budi to discuss ERP pricing structure.', status: 'COMPLETED', completedAt: ago(12), customerId: custABC.id, assignedToId: sales1.id, dueDate: ago(12), priority: 'MEDIUM' },
    { type: 'MEETING', subject: 'Product demonstration', description: 'On-site demo of CRM Enterprise modules.', status: 'COMPLETED', completedAt: ago(9), customerId: custABC.id, opportunityId: oppABC.id, assignedToId: sales1.id, dueDate: ago(9), priority: 'HIGH' },
    { type: 'EMAIL', subject: 'Sent quotation QUO-000001', description: 'Emailed official quotation to purchasing dept.', status: 'COMPLETED', completedAt: ago(8), customerId: custABC.id, opportunityId: oppABC.id, assignedToId: sales1.id, priority: 'MEDIUM' },
    { type: 'FOLLOW_UP', subject: 'Negotiation follow-up', description: 'Follow up on licensing renewal negotiation.', status: 'PENDING', customerId: custABC.id, opportunityId: oppNegotiation.id, assignedToId: sales1.id, dueDate: d(2), priority: 'HIGH' },
    { type: 'TASK', subject: 'Prepare cloud migration assessment', description: 'Draft technical assessment for phase 1 migration.', status: 'IN_PROGRESS', customerId: custMaju.id, opportunityId: oppMaju.id, assignedToId: sales2.id, dueDate: d(3), priority: 'MEDIUM' },
    { type: 'MEETING', subject: 'Demo scheduling call', description: 'Align schedules for Nusantara demo session.', status: 'PENDING', customerId: custNusantara.id, opportunityId: oppNusa.id, assignedToId: sales1.id, dueDate: d(1), priority: 'MEDIUM' },
    { type: 'NOTE', subject: 'Expo lead interest noted', description: 'Joko expressed interest in logistics CRM template.', status: 'COMPLETED', completedAt: ago(15), assignedToId: sales1.id, leadId: createdLeads[3].id, priority: 'LOW' },
    { type: 'CALL', subject: 'Qualification call with Ratna', description: 'Confirmed budget range and timeline.', status: 'COMPLETED', completedAt: ago(5), assignedToId: sales2.id, leadId: createdLeads[2].id, priority: 'MEDIUM' },
    { type: 'TASK', subject: 'Send revised proposal to Global Persada', description: 'Include mining industry case studies.', status: 'PENDING', assignedToId: sales2.id, leadId: createdLeads[6].id, dueDate: d(-1), priority: 'HIGH' },
    { type: 'MEETING', subject: 'Quarterly account review - PT ABC Indonesia', description: 'Review license utilization and expansion plan with management.', status: 'PENDING', customerId: custABC.id, assignedToId: salesManager.id, dueDate: d(2), priority: 'HIGH' },
    { type: 'CALL', subject: 'Check-in call with PT Maju Bersama', description: 'Post-implementation satisfaction check, probe upsell opportunity.', status: 'PENDING', customerId: custMaju.id, assignedToId: salesManager.id, dueDate: d(4), priority: 'MEDIUM' },
    { type: 'TASK', subject: 'Approve pending quotations', description: 'Review and approve quotations above discount threshold.', status: 'IN_PROGRESS', assignedToId: salesManager.id, dueDate: d(1), priority: 'HIGH' },
    { type: 'FOLLOW_UP', subject: 'Renewal negotiation wrap-up', description: 'Finalize renewal terms with procurement team.', status: 'COMPLETED', completedAt: ago(3), customerId: custNusantara.id, assignedToId: salesManager.id, dueDate: ago(3), priority: 'MEDIUM' },
  ];
  for (const a of activityData) {
    await prisma.activity.create({ data: a });
  }

  // ---------- Tickets ----------
  console.log('Creating tickets with SLA states...');
  async function createTicket(seq: number, data: Omit<Prisma.TicketUncheckedCreateInput, 'ticketNumber'>) {
    return prisma.ticket.create({
      data: { ticketNumber: `TKT-${String(seq).padStart(6, '0')}`, ...data },
    });
  }

  const tkt1 = await createTicket(1, {
    subject: 'Cannot export monthly sales report',
    description: 'Export button returns error 500 when generating PDF for last month.',
    category: 'Technical Support',
    priority: 'HIGH',
    status: 'RESOLVED',
    customerId: custABC.id,
    contactId: budiContact.id,
    assignedToId: support.id,
    slaDeadline: ago(2),
    slaStatus: 'RESOLVED',
    resolvedAt: ago(2),
    resolution: 'Fixed PDF renderer memory issue; deployed hotfix v2.3.1.',
    createdAt: ago(3),
  });
  const tkt2 = await createTicket(2, {
    subject: 'Request additional user licenses',
    description: 'Need 10 more user licenses for new sales hires.',
    category: 'Billing',
    priority: 'MEDIUM',
    status: 'IN_PROGRESS',
    customerId: custABC.id,
    contactId: budiContact.id,
    assignedToId: support2.id,
    slaDeadline: d(1),
    slaStatus: 'ON_TRACK',
    createdAt: ago(1),
  });
  const tkt3 = await createTicket(3, {
    subject: 'Dashboard loading very slowly',
    description: 'Executive dashboard takes over 30 seconds to load since Monday.',
    category: 'Technical Support',
    priority: 'CRITICAL',
    status: 'WAITING_CUSTOMER',
    customerId: custBank.id,
    assignedToId: support.id,
    slaDeadline: new Date(Date.now() + 30 * 60 * 1000),
    slaStatus: 'AT_RISK',
    createdAt: ago(0.2),
  });
  const tkt4 = await createTicket(4, {
    subject: 'Login page not accessible from branch office',
    description: 'Branch office IP range blocked after security update.',
    category: 'Technical Support',
    priority: 'CRITICAL',
    status: 'OPEN',
    customerId: custMaju.id,
    contactId: sitiContact.id,
    slaDeadline: ago(1),
    slaStatus: 'BREACHED',
    createdAt: ago(2),
  });
  const tkt5 = await createTicket(5, {
    subject: 'How to configure SLA reminders',
    description: 'Requesting guidance on setting up SLA escalation emails.',
    category: 'How-to Question',
    priority: 'LOW',
    status: 'CLOSED',
    customerId: custSinar.id,
    assignedToId: support2.id,
    slaDeadline: ago(10),
    slaStatus: 'RESOLVED',
    resolvedAt: ago(12),
    closedAt: ago(11),
    resolution: 'Shared knowledge base article and configured reminder template.',
    createdAt: ago(14),
  });
  const tkt6 = await createTicket(6, {
    subject: 'Data import mapping error',
    description: 'CSV import fails on contact phone column mapping.',
    category: 'Technical Support',
    priority: 'MEDIUM',
    status: 'ASSIGNED',
    customerId: custNusantara.id,
    contactId: agusC.id,
    assignedToId: support.id,
    slaDeadline: d(2),
    slaStatus: 'ON_TRACK',
    createdAt: ago(0.5),
  });

  await prisma.ticketComment.createMany({
    data: [
      { ticketId: tkt1.id, content: 'Investigating the PDF export service logs.', authorId: support.id, createdAt: ago(2.5) },
      { ticketId: tkt1.id, content: 'Hotfix deployed. Please verify the export works now.', authorId: support.id, createdAt: ago(2) },
      { ticketId: tkt1.id, content: 'Export works perfectly. Thank you!', authorId: support.id, isInternal: true, createdAt: ago(1.9) },
      { ticketId: tkt3.id, content: 'We are checking database query performance on the dashboard.', authorId: support.id, createdAt: ago(0.1) },
      { ticketId: tkt4.id, content: 'Escalated to network team to whitelist branch IPs.', authorId: support2.id, createdAt: ago(1.5) },
    ],
  });

  // ---------- Timeline ----------
  console.log('Building customer timelines...');
  const timelineData: Prisma.TimelineItemUncheckedCreateInput[] = [
    { type: 'LEAD_CREATED', title: 'Lead LED-000001 created', description: 'Ahmad Firmansyah @ PT Teknologi Nusantara', module: 'leads', recordId: createdLeads[1].id, leadId: createdLeads[1].id, createdAt: ago(30) },
    { type: 'LEAD_STATUS_CHANGED', title: 'Status changed to QUALIFIED', description: 'Lead LED-000001: CONTACTED → QUALIFIED', module: 'leads', recordId: createdLeads[1].id, leadId: createdLeads[1].id, createdAt: ago(27) },
    { type: 'LEAD_CONVERTED', title: 'Lead LED-000001 converted', description: 'Converted into customer CUS-000003, contact and opportunity OPP-000003', module: 'leads', recordId: createdLeads[1].id, leadId: createdLeads[1].id, customerId: custNusantara.id, opportunityId: oppNusa.id, createdAt: ago(25) },
    { type: 'OPPORTUNITY_CREATED', title: 'Opportunity OPP-000003 created', description: 'ERP Implementation', module: 'opportunities', recordId: oppNusa.id, customerId: custNusantara.id, opportunityId: oppNusa.id, createdAt: ago(25) },
    { type: 'ACTIVITY_COMPLETED', title: 'Meeting: Product demonstration', description: 'On-site demo of CRM Enterprise modules.', module: 'activities', recordId: null, customerId: custABC.id, opportunityId: oppABC.id, createdAt: ago(9) },
    { type: 'QUOTATION_CREATED', title: 'Quotation QUO-000001 created', description: 'Grand total for enterprise rollout', module: 'quotations', recordId: quo1.id, customerId: custABC.id, opportunityId: oppABC.id, quotationId: quo1.id, createdAt: ago(41) },
    { type: 'QUOTATION_APPROVED', title: 'Quotation QUO-000001 approved', description: 'Approved - standard discount within limit.', module: 'quotations', recordId: quo1.id, customerId: custABC.id, quotationId: quo1.id, createdAt: ago(40) },
    { type: 'OPPORTUNITY_STAGE_CHANGED', title: 'Stage moved to WON', description: 'OPP-000001: NEGOTIATION → WON', module: 'opportunities', recordId: oppABC.id, customerId: custABC.id, opportunityId: oppABC.id, createdAt: ago(10) },
    { type: 'TICKET_CREATED', title: 'Ticket TKT-000001 created', description: 'Cannot export monthly sales report', module: 'tickets', recordId: tkt1.id, customerId: custABC.id, ticketId: tkt1.id, createdAt: ago(3) },
    { type: 'TICKET_RESOLVED', title: 'Ticket TKT-000001 resolved', description: 'Fixed PDF renderer memory issue; deployed hotfix v2.3.1.', module: 'tickets', recordId: tkt1.id, customerId: custABC.id, ticketId: tkt1.id, createdAt: ago(2) },
  ];
  await prisma.timelineItem.createMany({ data: timelineData });

  // ---------- Notifications ----------
  console.log('Creating notifications...');
  await prisma.notification.createMany({
    data: [
      { userId: sales1.id, type: 'LEAD_ASSIGNMENT', title: 'New lead assigned to you', message: 'Lead LED-000007: Bayu Nugraha @ PT Aditama Solutions', link: '/leads', isRead: false, createdAt: ago(1) },
      { userId: salesManager.id, type: 'QUOTATION_APPROVAL', title: 'Quotation approval required', message: 'Quotation QUO-000002 requires your approval', link: '/quotations', isRead: false, createdAt: ago(0.5) },
      { userId: sales2.id, type: 'QUOTATION_REJECTION', title: 'Quotation rejected', message: 'Quotation QUO-000003 was rejected: Discount 25% exceeds policy limit of 10%.', link: '/quotations', isRead: false, createdAt: ago(5) },
      { userId: support.id, type: 'SLA_WARNING', title: 'SLA at risk', message: 'Ticket TKT-000003 is approaching its SLA deadline', link: '/tickets', isRead: false, createdAt: ago(0.1) },
      { userId: support.id, type: 'TICKET_RESOLUTION', title: 'Ticket resolved', message: 'Ticket TKT-000001 has been resolved', link: '/tickets', isRead: true, createdAt: ago(2) },
      { userId: sales1.id, type: 'FOLLOW_UP_DUE', title: 'Follow-up due tomorrow', message: 'Negotiation follow-up with PT ABC Indonesia', link: '/activities', isRead: false, createdAt: ago(0.3) },
    ],
  });

  // ---------- Audit logs ----------
  console.log('Creating sample audit logs...');
  await prisma.auditLog.createMany({
    data: [
      { userId: admin.id, action: 'LOGIN', module: 'auth', recordId: admin.id, recordLabel: admin.email, ipAddress: '127.0.0.1', createdAt: ago(1) },
      { userId: sales1.id, action: 'STATUS_CHANGE', module: 'opportunities', recordId: oppABC.id, recordLabel: 'OPP-000001', oldData: { stage: 'NEGOTIATION' }, newData: { stage: 'WON' }, ipAddress: '127.0.0.1', createdAt: ago(10) },
      { userId: salesManager.id, action: 'APPROVE', module: 'quotations', recordId: quo1.id, recordLabel: 'QUO-000001', newData: { status: 'APPROVED' }, ipAddress: '127.0.0.1', createdAt: ago(40) },
      { userId: salesManager.id, action: 'REJECT', module: 'quotations', recordId: null, recordLabel: 'QUO-000003', newData: { status: 'REJECTED' }, ipAddress: '127.0.0.1', createdAt: ago(5) },
      { userId: admin.id, action: 'CREATE', module: 'users', recordId: sales2.id, recordLabel: 'sales2@example.com', newData: { email: 'sales2@example.com', role: 'SALES' }, ipAddress: '127.0.0.1', createdAt: ago(60) },
    ],
  });

  console.log('\nSeed complete!');
  console.log('----------------------------------------');
  console.log('Demo accounts (password: %s)', DEMO_PASSWORD);
  console.log('  admin@example.com          (Super Admin)');
  console.log('  salesmanager@example.com   (Sales Manager)');
  console.log('  sales@example.com          (Sales)');
  console.log('  sales2@example.com         (Sales)');
  console.log('  marketing@example.com      (Marketing)');
  console.log('  support@example.com        (Customer Service)');
  console.log('  support2@example.com       (Customer Service)');
  console.log('  management@example.com     (Management)');
  console.log('----------------------------------------');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

Bisa. Untuk **Enterprise CRM System**, saya sarankan PRD-nya dibuat dengan pendekatan **enterprise workflow**, bukan sekadar kumpulan CRUD. Setiap modul harus memiliki hubungan data dan alur yang jelas dari **Lead → Opportunity → Quotation → Customer → Support → Retention**.

# PRD — Enterprise CRM System

**Version:** 1.0
**Status:** Product Requirements Document
**Target:** Enterprise / B2B Company
**Architecture:** Full-Stack Web Application
**Recommended Stack:** Next.js + TypeScript + NestJS + PostgreSQL

---

# 1. Product Overview

## 1.1 Nama Produk

**Enterprise CRM System**

## 1.2 Tujuan

Sistem digunakan untuk mengelola seluruh siklus hubungan perusahaan dengan pelanggan, mulai dari:

```text
Marketing
    ↓
Lead
    ↓
Qualification
    ↓
Opportunity
    ↓
Sales Pipeline
    ↓
Quotation
    ↓
Deal
    ↓
Customer
    ↓
Customer Service
    ↓
Retention / Upsell
```

Sistem harus memungkinkan setiap aktivitas customer terdokumentasi dan dapat dilacak oleh user sesuai role.

---

# 2. Target User

Sistem memiliki 6 role utama:

| Role                      | Fokus                                 |
| ------------------------- | ------------------------------------- |
| Super Admin               | Konfigurasi dan administrasi sistem   |
| Sales Manager             | Mengelola tim dan pipeline sales      |
| Sales / Account Executive | Mengelola lead, opportunity dan deal  |
| Marketing                 | Campaign dan lead generation          |
| Customer Service          | Ticket dan customer support           |
| Management                | Monitoring KPI dan business analytics |

---

# 3. Role & Permission

## 3.1 Super Admin

### Akses

* Dashboard
* User Management
* Role Management
* Permission Management
* Department
* Customer
* Lead
* Opportunity
* Sales
* Marketing
* Quotation
* Customer Service
* Reports
* Audit Log
* System Settings

### Tanggung jawab

* Membuat user
* Menentukan role
* Mengatur permission
* Mengatur master data
* Melihat audit log
* Mengatur konfigurasi sistem

---

# 4. Sales Manager

## Akses

* Dashboard
* Leads
* Opportunities
* Sales Pipeline
* Customers
* Quotations
* Activities
* Tasks
* Reports

## Fitur

### Team Management

* Melihat anggota sales
* Assign lead
* Reassign lead
* Monitoring aktivitas sales

### Sales Pipeline

* Melihat seluruh pipeline
* Monitoring deal
* Forecast revenue
* Monitoring conversion

### Approval

Sales Manager dapat melakukan approval:

```text
Sales
   ↓
Quotation
   ↓
Discount > Limit
   ↓
Sales Manager Approval
   ↓
Approved / Rejected
```

---

# 5. Sales / Account Executive

Ini adalah role utama yang menangani customer.

## Fitur

### Lead

* Create lead
* View lead
* Edit lead
* Assign lead
* Follow-up
* Qualify lead
* Reject lead
* Convert lead

### Customer

* Create customer
* Edit customer
* View customer
* Customer history
* Contact management

### Opportunity

* Create opportunity
* Update stage
* Set expected revenue
* Set probability
* Set closing date

### Activity

* Phone call
* Email
* Meeting
* Follow-up
* Note
* Task

### Quotation

* Create quotation
* Add product
* Set quantity
* Set price
* Request discount
* Submit approval
* Send quotation

---

# 6. Marketing

## Campaign Management

Marketing dapat membuat:

```text
Campaign
├── Name
├── Type
├── Start Date
├── End Date
├── Budget
├── Target
└── Status
```

Contoh:

```text
Campaign:
"Product Launch 2026"

Source:
Instagram

Budget:
Rp 50.000.000

Target Leads:
500
```

## Lead Generation

Lead dapat berasal dari:

* Website
* Instagram
* Facebook
* WhatsApp
* Event
* Referral
* Advertisement
* Manual Entry

## Lead Scoring

Contoh:

```text
Email opened       +10
Website visit      +10
Request demo       +30
Download brochure  +15
Meeting             +40
```

Score menentukan kualitas lead.

```text
0 - 30     Cold
31 - 60    Warm
61 - 100   Hot
```

---

# 7. Customer Service

## Ticket Management

Customer dapat memiliki banyak ticket.

```text
Customer
   │
   ├── Ticket #001
   ├── Ticket #002
   └── Ticket #003
```

Ticket memiliki:

* Ticket number
* Customer
* Subject
* Description
* Category
* Priority
* Assigned agent
* Status
* SLA
* Created date
* Resolved date

## Ticket Status

```text
OPEN
 ↓
ASSIGNED
 ↓
IN PROGRESS
 ↓
WAITING CUSTOMER
 ↓
RESOLVED
 ↓
CLOSED
```

---

# 8. Management

Management mendapatkan dashboard read-only untuk monitoring bisnis.

## KPI

### Sales

* Total Revenue
* Won Deals
* Lost Deals
* Pipeline Value
* Conversion Rate
* Average Deal Size

### Customer

* Total Customer
* New Customer
* Active Customer
* Inactive Customer
* Customer Retention

### Marketing

* Total Leads
* Qualified Leads
* Conversion
* Campaign Performance

### Support

* Open Ticket
* Resolved Ticket
* SLA Breach
* Average Resolution Time

---

# 9. Modul Customer Management

Customer memiliki struktur:

```text
Company
   │
   ├── Contacts
   │
   ├── Opportunities
   │
   ├── Quotations
   │
   ├── Activities
   │
   ├── Tickets
   │
   └── Customer History
```

## Customer Profile

Informasi:

* Company name
* Customer type
* Industry
* Address
* Phone
* Email
* Website
* Tax information
* Account owner
* Customer status

## Contact

Satu perusahaan dapat memiliki banyak contact.

Contoh:

```text
PT ABC

├── Budi — Director
├── Andi — Purchasing
└── Sinta — Finance
```

---

# 10. Lead Management

Lead adalah calon customer.

## Lead Fields

* Lead ID
* Name
* Company
* Email
* Phone
* Industry
* Source
* Campaign
* Owner
* Score
* Status
* Created date

## Lead Status

```text
NEW
 ↓
CONTACTED
 ↓
QUALIFIED
 ↓
CONVERTED
```

Alternatif:

```text
NEW
 ↓
CONTACTED
 ↓
UNQUALIFIED
```

---

# 11. Lead Conversion

Ini salah satu workflow terpenting.

Ketika Sales melakukan:

**Convert Lead**

sistem otomatis membuat:

```text
Lead
 │
 ├── Company
 │
 ├── Contact
 │
 └── Opportunity
```

Contoh:

```text
Lead #LD-001

PT ABC
Budi
Product: ERP System

        ↓ CONVERT

Customer
PT ABC
     +
Contact
Budi
     +
Opportunity
ERP Implementation
```

Lead tidak boleh hilang.

Status berubah:

```text
Lead = CONVERTED
```

dan menyimpan referensi ke customer/opportunity.

---

# 12. Opportunity Management

Opportunity adalah potensi transaksi.

## Fields

* Opportunity ID
* Customer
* Contact
* Owner
* Product
* Expected Revenue
* Probability
* Expected Close Date
* Stage
* Source
* Notes

---

# 13. Sales Pipeline

Pipeline menggunakan stage:

```text
NEW
 ↓
QUALIFICATION
 ↓
NEEDS ANALYSIS
 ↓
PROPOSAL
 ↓
NEGOTIATION
 ↓
WON / LOST
```

Contoh:

```text
NEW
       120 Deals
       Rp 1.2B

QUALIFICATION
       80 Deals
       Rp 900M

PROPOSAL
       45 Deals
       Rp 650M

NEGOTIATION
       20 Deals
       Rp 400M

WON
       12 Deals
       Rp 250M
```

Setiap perpindahan stage harus dicatat dalam **Opportunity History**.

---

# 14. Activity Management

Semua interaksi dengan customer dicatat.

Jenis:

```text
Call
Email
Meeting
Task
Note
Follow-up
```

Contoh:

```text
PT ABC

10 Aug
☎ Call
"Discussed ERP pricing"

12 Aug
📅 Meeting
"Product demonstration"

15 Aug
✉ Email
"Sent quotation"

18 Aug
📅 Follow-up
"Negotiation"
```

Semua aktivitas masuk ke **Customer Timeline**.

---

# 15. Quotation Management

Quotation dibuat berdasarkan Opportunity.

Alur:

```text
Opportunity
      ↓
Create Quotation
      ↓
Add Product
      ↓
Calculate Total
      ↓
Discount
      ↓
Approval
      ↓
Approved
      ↓
Send Customer
```

## Quotation

Memiliki:

* Quotation number
* Customer
* Contact
* Opportunity
* Products
* Quantity
* Unit Price
* Discount
* Tax
* Subtotal
* Grand Total
* Valid Until
* Terms
* Status

---

# 16. Quotation Approval

Jika discount melebihi batas:

```text
Sales
 ↓
Create Quotation
 ↓
Discount 20%
 ↓
Approval Required
 ↓
Sales Manager
 ↓
Approve
 ↓
Quotation Approved
```

Jika ditolak:

```text
Rejected
 ↓
Sales Edit
 ↓
Resubmit
```

---

# 17. Product Management

Master produk:

* Product code
* Product name
* Category
* Description
* Unit
* Price
* Tax
* Status

Produk digunakan oleh:

```text
Opportunity
     ↓
Quotation
     ↓
Sales Report
```

---

# 18. Customer Service Integration

Setelah customer melakukan transaksi:

```text
Customer
   ↓
Quotation
   ↓
Deal Won
   ↓
Customer Active
   ↓
Customer Service
```

Customer Service dapat melihat:

* Customer profile
* Contact
* Sales history
* Quotation
* Activities
* Previous tickets

Jadi CS tidak perlu meminta ulang informasi kepada customer.

---

# 19. Customer Timeline

Ini menjadi salah satu fitur utama CRM.

Contoh:

```text
CUSTOMER TIMELINE

10 Aug
Lead Created

11 Aug
Lead Contacted

13 Aug
Lead Converted

14 Aug
Opportunity Created

17 Aug
Meeting

20 Aug
Quotation Created

23 Aug
Quotation Approved

25 Aug
Deal Won

30 Aug
Support Ticket Created
```

Semua aktivitas customer tersimpan dalam satu timeline.

---

# 20. Notification

Sistem memberikan notification untuk:

* Lead baru
* Lead assignment
* Follow-up jatuh tempo
* Meeting
* Task
* Quotation approval
* Quotation rejected
* Ticket assignment
* SLA hampir habis
* Ticket resolved

Contoh:

```text
🔔 New Lead Assigned

Lead:
PT ABC

Assigned to:
Ramy

Source:
Website
```

---

# 21. Dashboard

## Sales Dashboard

```text
┌──────────────┬──────────────┬──────────────┐
│ Revenue      │ Won Deals    │ Conversion   │
│ Rp 850M      │ 85           │ 18.5%        │
└──────────────┴──────────────┴──────────────┘

Sales Pipeline

New             120
Qualification    80
Proposal         45
Negotiation      20
Won              12
```

## Marketing Dashboard

```text
Total Campaign       12
Total Leads       1,250
Qualified Leads      520
Conversion Rate      18%
Campaign ROI         32%
```

## Customer Service Dashboard

```text
Open Tickets          42
In Progress           27
Resolved              85
SLA Breach             4
Avg Resolution       4.2h
```

---

# 22. Reporting

Report yang tersedia:

### Sales

* Sales performance
* Revenue
* Pipeline
* Won/Lost
* Conversion
* Forecast

### Customer

* Customer growth
* Customer segmentation
* Top customer
* Customer activity

### Marketing

* Campaign performance
* Lead source
* Lead conversion
* Campaign ROI

### Support

* Ticket performance
* SLA
* Agent performance
* Resolution time

Export:

```text
PDF
Excel
CSV
```

---

# 23. Audit Log

Setiap aktivitas penting dicatat.

Contoh:

```text
User: Ramy
Action: UPDATE
Module: Opportunity
Record: OP-001

Before:
Stage = Proposal

After:
Stage = Negotiation

Date:
20 Aug 2026 10:32
```

Audit log tidak boleh dapat diubah oleh Sales/Marketing/CS.

---

# 24. RBAC

Permission menggunakan:

```text
Role
   ↓
Permission
   ↓
Module
   ↓
Action
```

Action:

```text
VIEW
CREATE
UPDATE
DELETE
APPROVE
EXPORT
ASSIGN
```

Contoh:

```text
Sales

Lead
✓ View
✓ Create
✓ Update
✗ Delete
✓ Assign

Quotation
✓ View
✓ Create
✓ Update
✗ Approve
```

---

# 25. Database Relationship

Struktur utama:

```text
users
  │
  └── roles
        │
        └── permissions


campaigns
    │
    ▼
  leads
    │
    ▼
customer
    │
    ├── contacts
    │
    ├── opportunities
    │       │
    │       ▼
    │   quotations
    │
    ├── activities
    │
    └── tickets
```

Relasi yang lebih detail:

```text
USER
 │
 ├── LEADS
 ├── OPPORTUNITIES
 ├── ACTIVITIES
 ├── TASKS
 └── TICKETS

CAMPAIGN
 │
 └── LEADS

LEAD
 │
 └── CONVERT
       │
       ├── CUSTOMER
       ├── CONTACT
       └── OPPORTUNITY

CUSTOMER
 │
 ├── CONTACTS
 ├── OPPORTUNITIES
 ├── QUOTATIONS
 ├── ACTIVITIES
 └── TICKETS

OPPORTUNITY
 │
 └── QUOTATIONS

PRODUCT
 │
 └── QUOTATION ITEMS
```

---

# 26. End-to-End Business Flow

Ini **alur utama sistem** yang harus benar-benar terhubung.

```text
                    MARKETING
                        │
                        ▼
                    CAMPAIGN
                        │
                        ▼
                      LEAD
                        │
                        ▼
                  LEAD SCORING
                        │
                        ▼
                  QUALIFICATION
                        │
              ┌─────────┴─────────┐
              │                   │
          UNQUALIFIED          QUALIFIED
                                  │
                                  ▼
                              CONVERSION
                                  │
                    ┌─────────────┼─────────────┐
                    ▼             ▼             ▼
                 CUSTOMER      CONTACT     OPPORTUNITY
                                                │
                                                ▼
                                           PIPELINE
                                                │
                                                ▼
                                           PROPOSAL
                                                │
                                                ▼
                                          QUOTATION
                                                │
                                                ▼
                                            APPROVAL
                                                │
                                      ┌─────────┴─────────┐
                                      ▼                   ▼
                                  REJECTED             APPROVED
                                      │                   │
                                      └──► EDIT            ▼
                                                        SEND
                                                          │
                                                          ▼
                                                     NEGOTIATION
                                                          │
                                                ┌─────────┴─────────┐
                                                ▼                   ▼
                                              LOST                WON
                                                                    │
                                                                    ▼
                                                               CUSTOMER
                                                                    │
                                                                    ▼
                                                            CUSTOMER SERVICE
                                                                    │
                                                                    ▼
                                                                 TICKET
                                                                    │
                                                                    ▼
                                                                RESOLVED
                                                                    │
                                                                    ▼
                                                              RETENTION
                                                                    │
                                                                    ▼
                                                                  UPSELL
```

---

# 27. Business Rules Penting

### Lead

* Lead harus mempunyai owner.
* Lead tidak boleh dikonversi tanpa data wajib.
* Lead yang sudah converted tidak dapat dikonversi ulang.
* Semua perubahan status dicatat.

### Opportunity

* Opportunity harus memiliki customer.
* Opportunity harus memiliki sales owner.
* Stage tidak boleh lompat sembarangan jika workflow mengharuskan urutan.
* Won/Lost wajib memiliki alasan.

### Quotation

* Quotation harus berasal dari opportunity.
* Total otomatis dihitung.
* Discount di atas threshold memerlukan approval.
* Quotation yang sudah approved tidak dapat diedit sembarangan.

### Ticket

* Ticket harus memiliki customer.
* Ticket harus memiliki priority.
* Ticket harus memiliki assigned agent.
* SLA dihitung berdasarkan priority.

### Audit

* Create/update/delete/approve wajib dicatat.
* Audit log immutable.

---

# 28. Security

Sistem enterprise wajib memiliki:

* Authentication
* Authorization
* RBAC
* Password hashing
* JWT/session management
* Rate limiting
* Input validation
* SQL injection protection
* XSS protection
* CSRF protection
* Audit log
* Login history
* Session management

---

# 29. Recommended Tech Stack

Untuk project ini saya tetap merekomendasikan:

```text
Frontend
Next.js
TypeScript
Tailwind CSS
shadcn/ui
React Hook Form
Zod
TanStack Query

Backend
NestJS
TypeScript
REST API
WebSocket

Database
PostgreSQL
Prisma ORM

Authentication
JWT
Refresh Token
RBAC

Cache
Redis

Charts
Recharts

Export
ExcelJS
PDF

Email
SMTP / Resend

Testing
Jest
Playwright

Version Control
Git
GitHub
```

---

# 30. Struktur Project

```text
enterprise-crm/
│
├── frontend/
│   ├── app/
│   ├── components/
│   ├── features/
│   │   ├── dashboard/
│   │   ├── leads/
│   │   ├── customers/
│   │   ├── opportunities/
│   │   ├── quotations/
│   │   ├── activities/
│   │   ├── campaigns/
│   │   ├── tickets/
│   │   └── reports/
│   └── lib/
│
├── backend/
│   ├── src/
│   │   ├── auth/
│   │   ├── users/
│   │   ├── roles/
│   │   ├── customers/
│   │   ├── leads/
│   │   ├── opportunities/
│   │   ├── quotations/
│   │   ├── products/
│   │   ├── activities/
│   │   ├── campaigns/
│   │   ├── tickets/
│   │   ├── notifications/
│   │   ├── reports/
│   │   └── audit-log/
│   └── prisma/
│
└── docs/
    └── PRD.md
```

---

# 31. MVP vs Enterprise

Supaya project tidak terlalu besar sejak awal, pengerjaannya sebaiknya bertahap.

### Phase 1 — Core CRM

```text
Authentication
RBAC
Dashboard
Users
Customers
Contacts
Leads
Lead Conversion
Activities
```

### Phase 2 — Sales

```text
Opportunities
Pipeline
Products
Quotations
Approval
Sales Reports
```

### Phase 3 — Marketing

```text
Campaign
Lead Source
Lead Scoring
Campaign Analytics
```

### Phase 4 — Customer Service

```text
Tickets
SLA
Assignment
Customer Timeline
Support Reports
```

### Phase 5 — Enterprise

```text
Notifications
Email
Audit Log
Advanced Reports
Excel/PDF Export
WebSocket
Advanced Permission
Activity Monitoring
```

### Phase 6 — Advanced/AI

```text
AI Sales Assistant
Lead Scoring Prediction
Sales Forecast
Customer Churn Prediction
AI Customer Summary
Natural Language Analytics
```

---

## 🎯 Target akhir project

Kalau seluruh phase selesai, aplikasi kamu bukan lagi sekadar **"CRM CRUD"**, tetapi menjadi:

**Marketing → Lead Management → Sales CRM → Quotation → Customer Management → Customer Service → Analytics → Retention**

dengan **6 role, RBAC, approval workflow, customer timeline, audit trail, notification, reporting, dan database relational yang saling terhubung**.



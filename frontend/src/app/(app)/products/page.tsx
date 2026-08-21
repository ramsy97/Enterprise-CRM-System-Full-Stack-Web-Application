'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, getApiError } from '@/lib/api';
import { Card, PageHeader, Spinner, EmptyState } from '@/components/ui/card';
import { DataTable, Pagination, SearchInput, type Column } from '@/components/ui/data-table';
import { StatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { Input, Select, Textarea } from '@/components/ui/input';
import { formatIDRFull, formatDate } from '@/lib/utils';

interface Product {
  id: string;
  productCode: string;
  name: string;
  category: string;
  unit: string;
  price: number;
  taxRate: number;
  isActive: boolean;
}

export default function ProductsPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', category: 'Software License', unit: 'License', price: 0, taxRate: 11 });

  const { data, isLoading } = useQuery({
    queryKey: ['products', page, search],
    queryFn: async () => (await api.get('/products', { params: { page, limit: 15, search: search || undefined } })).data,
  });

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await api.post('/products', { ...form, price: Number(form.price) });
      setCreateOpen(false);
      setForm({ name: '', category: 'Software License', unit: 'License', price: 0, taxRate: 11 });
      qc.invalidateQueries({ queryKey: ['products'] });
    } catch (err) {
      setError(getApiError(err));
    }
  }

  const columns: Column<Product>[] = [
    {
      key: 'name',
      header: 'Product',
      render: (p) => (
        <div>
          <p className="font-medium text-primary">{p.name}</p>
          <p className="text-caption text-on-surface-variant">{p.productCode}</p>
        </div>
      ),
    },
    { key: 'category', header: 'Category', render: (p) => p.category },
    { key: 'unit', header: 'Unit', render: (p) => p.unit },
    { key: 'price', header: 'Price', sortable: true, render: (p) => <span className="tnum font-medium">{formatIDRFull(p.price)}</span> },
    { key: 'taxRate', header: 'Tax', render: (p) => <span className="tnum">{p.taxRate}%</span> },
    { key: 'isActive', header: 'Status', render: (p) => <StatusBadge status={p.isActive ? 'ACTIVE' : 'INACTIVE'} /> },
  ];

  return (
    <div>
      <PageHeader
        title="Products"
        subtitle="Product catalog used for opportunities and quotations."
        actions={<Button icon="add" onClick={() => setCreateOpen(true)}>New Product</Button>}
      />
      <Card>
        <div className="flex flex-col sm:flex-row gap-3 p-4 border-b border-outline-variant">
          <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search products..." />
        </div>
        {isLoading ? (
          <Spinner />
        ) : !data?.data?.length ? (
          <EmptyState icon="inventory_2" title="No products found" />
        ) : (
          <>
            <DataTable columns={columns} data={data.data} />
            <Pagination page={data.meta.page} totalPages={data.meta.totalPages} total={data.meta.total} onPage={setPage} />
          </>
        )}
      </Card>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="New Product">
        <form onSubmit={handleCreate} className="space-y-4">
          <Input label="Product Name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <div className="grid grid-cols-2 gap-4">
            <Select label="Category" options={['Software License', 'Add-on Module', 'Professional Services', 'Support Plan'].map((v) => ({ value: v, label: v }))} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
            <Select label="Unit" options={['License', 'Man-day', 'Year', 'Month'].map((v) => ({ value: v, label: v }))} value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input label="Price (IDR)" type="number" min={0} required value={form.price} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} />
            <Input label="Tax Rate (%)" type="number" min={0} max={100} value={form.taxRate} onChange={(e) => setForm({ ...form, taxRate: Number(e.target.value) })} />
          </div>
          {error && <p className="text-body-sm text-error">{error}</p>}
          <div className="flex justify-end space-x-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit">Create Product</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

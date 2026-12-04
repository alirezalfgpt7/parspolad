import React from 'react';
import { ArrowRight, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';

export const AdminNotFoundPage: React.FC = () => (
  <section className="mx-auto flex min-h-[55vh] max-w-2xl flex-col items-center justify-center rounded-3xl border border-(--theme-card-border) bg-(--theme-card-surface) px-6 py-12 text-center shadow-(--theme-card-shadow)">
    <span className="grid h-14 w-14 place-items-center rounded-2xl bg-(--theme-primary)/10 text-(--theme-primary-ink)">
      <ShieldAlert className="h-7 w-7" aria-hidden="true" />
    </span>
    <p className="mt-5 font-mono text-6xl font-black tracking-tight text-(--theme-primary-ink)">404</p>
    <h1 className="mt-3 text-xl font-extrabold text-(--theme-text)">صفحهٔ پنل مدیریت پیدا نشد</h1>
    <p className="mt-2 max-w-md text-sm leading-7 text-(--theme-text-muted)">
      نشانی واردشده با هیچ‌یک از بخش‌های پنل مدیریت مطابقت ندارد.
    </p>
    <Link
      to="/admin"
      className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-xl bg-(--theme-btn-bg) px-5 py-2.5 text-sm font-bold text-(--theme-btn-text) transition hover:bg-(--theme-btn-hover)"
    >
      <ArrowRight className="h-4 w-4" aria-hidden="true" />
      بازگشت به داشبورد
    </Link>
  </section>
);

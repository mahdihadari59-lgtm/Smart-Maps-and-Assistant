/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Database, CheckCircle2 } from 'lucide-react';

export function DatabaseView() {
  const tables = [
    { name: 'pois', rows: 312, status: 'فعال با ایندکس R-tree' },
    { name: 'markets', rows: 95, status: 'فعال' },
    { name: 'schools', rows: 340, status: 'فعال' },
    { name: 'traffic_cameras', rows: 56, status: 'برخط' },
    { name: 'accident_hotspots', rows: 48, status: 'تحلیل ریسک فعال' },
    { name: 'graph_knowledge_entities', rows: 1480, status: 'متصل به گراف دانش' },
    { name: 'graph_knowledge_relations', rows: 3210, status: 'معتبر' },
    { name: 'rag_embeddings', rows: 890, status: 'ایندکس FTS5' },
  ];

  return (
    <div className="space-y-6" dir="rtl">
      <div className="bg-white border border-slate-200 rounded-2xl p-6">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-teal-50 text-teal-800 mb-2">
          <Database className="w-3.5 h-3.5 text-teal-700" />
          وضعیت پایگاه داده مرکزی (Master Database Status)
        </div>
        <h2 className="text-xl font-bold text-slate-900">وضعیت اسکیما، جداول SQLite و یکپارچگی پایگاه داده HDP</h2>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        <div className="px-5 py-4 border-b border-slate-200 font-bold text-xs text-slate-900 flex items-center justify-between">
          <span>فهرست جداول مستر (`hormozgan_master_final.db`)</span>
          <span className="text-xs font-mono text-emerald-700">WAL Mode فعال</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="px-5 py-3">نام جدول / نما</th>
                <th className="px-5 py-3">تعداد رکوردها</th>
                <th className="px-5 py-3">وضعیت سیستم</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {tables.map((t, idx) => (
                <tr key={idx} className="hover:bg-slate-50 transition-colors">
                  <td className="px-5 py-3.5 font-mono font-bold text-slate-900">{t.name}</td>
                  <td className="px-5 py-3.5 font-mono">{t.rows} رکورد</td>
                  <td className="px-5 py-3.5">
                    <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      {t.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

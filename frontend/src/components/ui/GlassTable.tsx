import type React from "react";

export interface GlassTableColumn<T> {
  key: string;
  header: React.ReactNode;
  align?: "left" | "right";
  render: (row: T) => React.ReactNode;
}

export interface GlassTableProps<T> {
  columns: GlassTableColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  emptyText?: string;
}

export function GlassTable<T>({
  columns,
  rows,
  rowKey,
  emptyText = "No records found.",
}: GlassTableProps<T>) {
  return (
    <div className="overflow-x-auto rounded-xl border border-white/15 bg-black/40">
      <table className="w-full border-collapse text-left text-xs">
        <thead>
          <tr className="border-b border-white/15 bg-white/5 text-[11px] uppercase tracking-wide text-[#d1d5db]">
            {columns.map((col) => (
              <th
                key={col.key}
                className={`px-3 py-2.5 font-semibold ${
                  col.align === "right" ? "text-right" : "text-left"
                }`}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-white/10">
          {rows.length === 0 ? (
            <tr>
              <td
                colSpan={columns.length}
                className="px-3 py-6 text-center text-[#9ca3af]"
              >
                {emptyText}
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr key={rowKey(row)} className="hover:bg-white/5">
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={`px-3 py-2.5 text-[#f5f5f7] ${
                      col.align === "right" ? "text-right tabular-nums" : "text-left"
                    }`}
                  >
                    {col.render(row)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

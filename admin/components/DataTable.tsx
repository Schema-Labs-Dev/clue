export interface Column<T> {
  key: string;
  header: string;
  render: (row: T) => React.ReactNode;
  className?: string;
}

export default function DataTable<T extends { id?: string }>({
  columns,
  data,
  keyExtractor,
}: {
  columns: Column<T>[];
  data: T[];
  keyExtractor?: (row: T, index: number) => string;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-black/[0.06]">
            {columns.map((col) => (
              <th key={col.key} className={`text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider ${col.className || ''}`}>
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, i) => (
            <tr key={keyExtractor ? keyExtractor(row, i) : row.id || String(i)} className="border-b border-black/[0.04] hover:bg-gray-50/50 transition-colors">
              {columns.map((col) => (
                <td key={col.key} className={`py-3.5 px-4 ${col.className || ''}`}>
                  {col.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

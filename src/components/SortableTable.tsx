import { useMemo, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { rowClick } from '../lib/rowClick';
import { sortRows, type SortDirection, type SortValue } from '../lib/sort';
import { useTableSort, type TableSort } from '../lib/useTableSort';
import SortableHeader from './SortableHeader';

export type ColumnDef<T, K extends string> = {
  key: K;
  label: string;
  // Direction of the first click on the header; the second click reverses it.
  firstDirection: SortDirection;
  value: (row: T) => SortValue;
  cell: (row: T) => ReactNode;
};

type Props<T, K extends string> = {
  // In display order: header and cell come from the same entry, so reordering is one move.
  columns: readonly ColumnDef<T, K>[];
  // Their order breaks ties, so it should match the default sort.
  rows: readonly T[];
  defaultSort: TableSort<K>;
  // Page of a row; the whole row is clickable.
  rowPath: (row: T) => string;
};

function SortableTable<T extends { id: string }, K extends string>({ columns, rows, defaultSort, rowPath }: Props<T, K>) {
  const navigate = useNavigate();
  const firstDirection = useMemo(
    () => Object.fromEntries(columns.map((c) => [c.key, c.firstDirection])) as Record<K, SortDirection>,
    [columns],
  );
  const { sort, toggle } = useTableSort<K>(firstDirection, defaultSort);
  const sorted = useMemo(() => {
    const column = columns.find((c) => c.key === sort.column) ?? columns[0];
    return sortRows(rows, column.value, sort.direction);
  }, [columns, rows, sort.column, sort.direction]);

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {columns.map((column) => (
              <SortableHeader key={column.key} column={column.key} label={column.label} sort={sort} onSort={toggle} />
            ))}
          </tr>
        </thead>
        <tbody>
          {sorted.map((row) => (
            <tr key={row.id} className="clickable-row" onClick={rowClick(() => navigate(rowPath(row)))}>
              {columns.map((column) => (
                <td key={column.key}>{column.cell(row)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default SortableTable;

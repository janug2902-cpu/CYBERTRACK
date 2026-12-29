"use client";
import {
  getCoreRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { Row } from "@/lib/model";
import { RecordActions, useStore } from "./store";
export function Table({ list, columns }: { list: Row[]; columns: string[] }) {
  const { open } = useStore();
  // TanStack Table v8 supplies mutable accessors. Keep this component outside compiler memoization.
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: list,
    columns: columns.map((accessorKey) => ({ accessorKey })),
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    autoResetPageIndex: false,
  });
  return (
    <div className="scroll">
      <table>
        <thead>
          <tr>
            {table.getFlatHeaders().map((h) => (
              <th key={h.id}>
                <button
                  className="plain"
                  onClick={h.column.getToggleSortingHandler()}
                >
                  {h.id} ↕
                </button>
              </th>
            ))}
            <th className="action-cell">Actions</th>
          </tr>
        </thead>
        <tbody>
          {table.getRowModel().rows.map(({ original: r }) => (
            <tr key={r.id}>
              {columns.map((k, i) => (
                <td key={k}>
                  {i ? (
                    r[k] || "—"
                  ) : (
                    <button className="plain" onClick={() => open(r)}>
                      {r.title}
                    </button>
                  )}
                </td>
              ))}
              <td className="action-cell">
                <RecordActions row={r} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="actions">
        <button
          disabled={!table.getCanPreviousPage()}
          onClick={() => table.previousPage()}
        >
          Previous
        </button>
        {table.getState().pagination.pageIndex + 1} / {table.getPageCount()}
        <button
          disabled={!table.getCanNextPage()}
          onClick={() => table.nextPage()}
        >
          Next
        </button>
      </div>
    </div>
  );
}

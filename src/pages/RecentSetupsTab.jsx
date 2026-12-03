import React, { useEffect, useState } from 'react';
import {
    RefreshCw,
    ChevronDown,
    ChevronRight,
    Database,
    Table2,
    Columns3,
    Save,
    Trash2,
    Copy,
    Code2,
    CheckSquare,
    Square,
    X,
    Loader2
} from 'lucide-react';
import { toast } from 'react-toastify';
import API from '../services/api';

function normalizeSetupItem(setup, index) {
    const rawTables = Array.isArray(setup.tables)
        ? setup.tables
        : Array.isArray(setup.selectedTables)
        ? setup.selectedTables.map((t) =>
              typeof t === 'string'
                  ? { tableName: t, columns: [], isSelected: true }
                  : { ...t, isSelected: t.isSelected !== false }
          )
        : [];

    const tables = rawTables.map((tbl, tIdx) => {
        const tableName = tbl.tableName || tbl.sheetName || tbl.name || `Table_${tIdx + 1}`;
        const rawCols = Array.isArray(tbl.columns)
            ? tbl.columns
            : Array.isArray(tbl.selectedColumns)
            ? tbl.selectedColumns
            : [];

        const isChecked =
            tbl.isSelected !== undefined
                ? Boolean(tbl.isSelected)
                : tbl.checked !== undefined
                ? Boolean(tbl.checked)
                : true;

const hasSelectedColsArray = Array.isArray(tbl.selectedColumns);
const selectedSet = new Set(
    (tbl.selectedColumns || []).map((c) =>
        String(typeof c === 'string' ? c : c.name || c.columnName)
    )
);

const columns = rawCols.map((col, cIdx) => {
    const colName =
        typeof col === 'string'
            ? col
            : col.name || col.columnName || col.field || `Column_${cIdx + 1}`;

    let colChecked;
    if (hasSelectedColsArray) {
        // DB ka selectedColumns array hi final truth hai (agar usmein nahi hai toh false)
        colChecked = selectedSet.has(String(colName));
    } else if (typeof col === 'object' && col !== null && col.checked !== undefined) {
        colChecked = Boolean(col.checked);
    } else {
        colChecked = isChecked;
    }

    return { name: colName, checked: colChecked };
});

        return {
            ...tbl,
            _tableKey: tbl._id || `${setup._id || index}-tbl-${tIdx}`,
            tableName,
            checked: isChecked,
            columns
        };
    });

    return {
        ...setup,
        _setupKey: setup._id || `setup-${index}`,
        tables
    };
}

export default function RecentSetupsTab({
    recentSetups,
    onRefresh,
    onSaveSetup,
    onDeleteSetup,
    onDuplicateSetup
}) {
    const initialList = Array.isArray(recentSetups)
        ? recentSetups
        : recentSetups?.setups || recentSetups?.recentSetups || [];

    const [items, setItems] = useState(() => initialList.map(normalizeSetupItem));
    const [expandedDbs, setExpandedDbs] = useState({});
    const [expandedTables, setExpandedTables] = useState({});
    const [dirtyIds, setDirtyIds] = useState({});
    const [savingId, setSavingId] = useState(null);
    const [inspectSetup, setInspectSetup] = useState(null);


    useEffect(() => {
        const list = Array.isArray(recentSetups)
            ? recentSetups
            : recentSetups?.setups || recentSetups?.recentSetups || [];
        setItems(list.map(normalizeSetupItem));
        setDirtyIds({});
    }, [recentSetups]);

    const toggleDbExpand = (setupKey) => {
        setExpandedDbs((prev) => ({ ...prev, [setupKey]: !prev[setupKey] }));
    };

    const toggleTableExpand = (tableKey) => {
        setExpandedTables((prev) => ({ ...prev, [tableKey]: !prev[tableKey] }));
    };

    const markDirty = (setupKey) => {
        setDirtyIds((prev) => ({ ...prev, [setupKey]: true }));
    };

    const handleToggleTableCheckbox = (e, setupKey, tableKey) => {
        e.stopPropagation();
        setItems((prev) =>
            prev.map((setup) => {
                if (setup._setupKey !== setupKey) return setup;
                const updatedTables = setup.tables.map((tbl) => {
                    if (tbl._tableKey !== tableKey) return tbl;
                    const nextChecked = !tbl.checked;
                    return {
                        ...tbl,
                        checked: nextChecked,
                        columns: tbl.columns.map((c) => ({ ...c, checked: nextChecked }))
                    };
                });
                return { ...setup, tables: updatedTables };
            })
        );
        markDirty(setupKey);
    };

const handleToggleColumnCheckbox = (e, setupKey, tableKey, colIndex) => {
    e.stopPropagation();
    setItems((prev) =>
        prev.map((setup) => {
            if (setup._setupKey !== setupKey) return setup;
            const updatedTables = setup.tables.map((tbl) => {
                if (tbl._tableKey !== tableKey) return tbl;
                const nextCols = tbl.columns.map((col, idx) =>
                    idx === colIndex ? { ...col, checked: !col.checked } : col
                );
                return {
                    ...tbl,
                    columns: nextCols
                };
            });
            return { ...setup, tables: updatedTables };
        })
    );
    markDirty(setupKey);
};

    const handleSelectAllInDb = (e, setupKey, selectAll) => {
        e.stopPropagation();
        setItems((prev) =>
            prev.map((setup) => {
                if (setup._setupKey !== setupKey) return setup;
                return {
                    ...setup,
                    tables: setup.tables.map((tbl) => ({
                        ...tbl,
                        checked: selectAll,
                        columns: tbl.columns.map((c) => ({ ...c, checked: selectAll }))
                    }))
                };
            })
        );
        markDirty(setupKey);
    };

    const handleSaveChanges = async (e, setup) => {
        e.stopPropagation();

        const tablesPayload = setup.tables.map((t) => ({
            tableName: t.tableName,
            isSelected: Boolean(t.checked),
            selectedColumns: t.columns.filter((c) => c.checked).map((c) => c.name)
        }));

        const payload = {
            dbName: setup.dbName || setup.sourceName,
            tables: tablesPayload
        };

        try {
            setSavingId(setup._setupKey);

            if (onSaveSetup) {
                await onSaveSetup(setup._id, payload);
            } else if (setup._id) {
                const res = await API.put(`/dashboard/setups/${setup._id}`, payload);
                if (res.data?.success && res.data.setup) {
                    setItems((prev) =>
                        prev.map((item) =>
                            item._setupKey === setup._setupKey
                                ? normalizeSetupItem(res.data.setup, 0)
                                : item
                        )
                    );
                }
                toast.success('Database table & column selection saved to database!');
            } else {
                toast.info('Local setup selection updated.');
            }

            setDirtyIds((prev) => {
                const next = { ...prev };
                delete next[setup._setupKey];
                return next;
            });
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to save changes to database.');
        } finally {
            setSavingId(null);
        }
    };

    const handleDuplicate = async (e, setup) => {
        e.stopPropagation();
        const copyPayload = {
            dbName: `${setup.dbName || setup.sourceName || 'Database'} (Copy)`,
            sourceType: setup.sourceType,
            sourceUrl: setup.sourceUrl,
            sheetId: setup.sheetId,
            host: setup.host,
            user: setup.user,
            selectedTables: setup.tables
                .filter((t) => t.checked)
                .map((t) => ({
                    tableName: t.tableName,
                    tableRole: t.tableRole || '',
                    columns: t.columns.filter((c) => c.checked).map((c) => c.name),
                    rowsData: t.rowsData || []
                }))
        };

        try {
            if (onDuplicateSetup) {
                await onDuplicateSetup(setup, copyPayload);
            } else {
                const res = await API.post('/dashboard/save-setup', copyPayload);
                const created = res.data?.savedData || {
                    ...setup,
                    _id: `copy-${Date.now()}`,
                    dbName: copyPayload.dbName,
                    createdAt: new Date().toISOString()
                };
                setItems((prev) => [normalizeSetupItem(created, 0), ...prev]);
                toast.success('Setup duplicated.');
            }
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to duplicate setup.');
        }
    };

    const handleDelete = async (e, setup) => {
        e.stopPropagation();
        try {
            if(confirm("Are your sure you want to delete this database")){
                
            if (onDeleteSetup) {
                await onDeleteSetup(setup);
            } else if (setup._id) {
                await API.delete(`/dashboard/setups/${setup._id}`);
                toast.success('Setup deleted.');
            }
            setItems((prev) => prev.filter((item) => item._setupKey !== setup._setupKey));
        }
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to delete setup.');
        }
    };

    return (
        <div className="space-y-6 max-w-6xl mx-auto">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-xl font-bold tracking-tight text-foreground">
                        View Recent Database Setups
                    </h1>
                    <p className="text-xs text-muted-foreground mt-0.5">
                        Click a database to view tables, click a table to edit column checkboxes, and save to database
                    </p>
                </div>
                {onRefresh && (
                    <button
                        type="button"
                        onClick={onRefresh}
                        className="px-3.5 py-2 bg-card border border-border text-foreground rounded-lg text-xs font-semibold hover:bg-muted transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                    >
                        <RefreshCw className="w-3.5 h-3.5" /> Refresh List
                    </button>
                )}
            </div>

            <div className="bg-card border border-border rounded-xl overflow-hidden shadow-xs">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs text-foreground">
                        <thead className="bg-muted text-muted-foreground uppercase tracking-wider border-b border-border">
                            <tr>
                                <th className="p-3.5">Source / DB Name</th>
                                <th className="p-3.5">Tables / Columns</th>
                                <th className="p-3.5">Timestamp</th>
                                <th className="p-3.5">Status</th>
                                <th className="p-3.5 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {items.length > 0 ? (
                                items.map((setup) => {
                                    const isDbOpen = Boolean(expandedDbs[setup._setupKey]);
                                    const activeTablesCount = setup.tables.filter((t) => t.checked).length;
                                    const activeColsCount = setup.tables.reduce(
                                        (sum, t) =>
                                            sum +
                                            (t.checked ? t.columns.filter((c) => c.checked).length : 0),
                                        0
                                    );
                                    const isDirty = Boolean(dirtyIds[setup._setupKey]);
                                    const isSavingThis = savingId === setup._setupKey;

                                    return (
                                        <React.Fragment key={setup._setupKey}>
                                            <tr
                                                onClick={() => toggleDbExpand(setup._setupKey)}
                                                className="hover:bg-muted/40 transition cursor-pointer"
                                            >
                                                <td className="p-3.5 font-bold text-foreground">
                                                    <div className="flex items-center gap-2">
                                                        {isDbOpen ? (
                                                            <ChevronDown className="w-4 h-4 text-amber-500 shrink-0" />
                                                        ) : (
                                                            <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                                                        )}
                                                        <Database className="w-4 h-4 text-sky-500 shrink-0" />
                                                        <div>
                                                            <div>
                                                                {setup.dbName ||
                                                                    setup.sourceName ||
                                                                    'SQL / Sheet Source'}
                                                            </div>
                                                            <div className="text-[10px] font-mono text-muted-foreground font-normal">
                                                                {setup._id || 'Local Setup'}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </td>

                                                <td className="p-3.5 text-muted-foreground">
                                                    <span className="font-semibold text-foreground">
                                                        {activeTablesCount}/{setup.tables.length}
                                                    </span>{' '}
                                                    tables ·{' '}
                                                    <span className="font-semibold text-foreground">
                                                        {activeColsCount}
                                                    </span>{' '}
                                                    cols selected
                                                </td>

                                                <td className="p-3.5 text-muted-foreground">
                                                    {setup.createdAt
                                                        ? new Date(setup.createdAt).toLocaleString()
                                                        : 'N/A'}
                                                </td>

                                                <td className="p-3.5">
                                                    {isDirty ? (
                                                        <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-500 text-[10px] font-bold uppercase">
                                                            Unsaved Edits
                                                        </span>
                                                    ) : (
                                                        <span className="text-xs text-sky-500 font-bold">
                                                            Active User Profile
                                                        </span>
                                                    )}
                                                </td>

                                                <td
                                                    className="p-3.5 text-right"
                                                    onClick={(e) => e.stopPropagation()}
                                                >
                                                    <div className="inline-flex items-center gap-1.5">
                                                        <button
                                                            type="button"
                                                            disabled={isSavingThis}
                                                            onClick={(e) => handleSaveChanges(e, setup)}
                                                            title="Save Table & Column Selection to Database"
                                                            className="px-2.5 py-1.5 bg-emerald-500/15 text-emerald-500 hover:bg-emerald-500 hover:text-white disabled:opacity-50 rounded-lg font-semibold transition flex items-center gap-1 cursor-pointer"
                                                        >
                                                            {isSavingThis ? (
                                                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                                            ) : (
                                                                <Save className="w-3.5 h-3.5" />
                                                            )}
                                                            <span>Save</span>
                                                        </button>

                                                        <button
                                                            type="button"
                                                            onClick={(e) => handleDuplicate(e, setup)}
                                                            title="Duplicate Setup"
                                                            className="p-1.5 bg-sky-500/15 text-sky-500 hover:bg-sky-500 hover:text-white rounded-lg transition cursor-pointer"
                                                        >
                                                            <Copy className="w-3.5 h-3.5" />
                                                        </button>

                                                        <button
                                                            type="button"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                setInspectSetup(setup);
                                                            }}
                                                            title="Inspect Schema JSON"
                                                            className="p-1.5 bg-muted text-foreground hover:bg-muted/80 rounded-lg transition cursor-pointer"
                                                        >
                                                            <Code2 className="w-3.5 h-3.5" />
                                                        </button>

                                                        <button
                                                            type="button"
                                                            onClick={(e) => handleDelete(e, setup)}
                                                            title="Delete Setup"
                                                            className="p-1.5 bg-red-500/15 text-red-500 hover:bg-red-500 hover:text-white rounded-lg transition cursor-pointer"
                                                        >
                                                            <Trash2 className="w-3.5 h-3.5" />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>

                                            {isDbOpen && (
                                                <tr className="bg-muted/20">
                                                    <td colSpan="5" className="p-4 space-y-3">
                                                        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-border">
                                                            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                                                                Tables in {setup.dbName || setup.sourceName}
                                                            </span>
                                                            <div className="flex items-center gap-2">
                                                                <button
                                                                    type="button"
                                                                    onClick={(e) =>
                                                                        handleSelectAllInDb(
                                                                            e,
                                                                            setup._setupKey,
                                                                            true
                                                                        )
                                                                    }
                                                                    className="px-2 py-1 rounded bg-background border border-border text-[11px] font-semibold hover:bg-muted transition inline-flex items-center gap-1 cursor-pointer"
                                                                >
                                                                    <CheckSquare className="w-3 h-3 text-emerald-500" />{' '}
                                                                    Select All
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={(e) =>
                                                                        handleSelectAllInDb(
                                                                            e,
                                                                            setup._setupKey,
                                                                            false
                                                                        )
                                                                    }
                                                                    className="px-2 py-1 rounded bg-background border border-border text-[11px] font-semibold hover:bg-muted transition inline-flex items-center gap-1 cursor-pointer"
                                                                >
                                                                    <Square className="w-3 h-3 text-muted-foreground" />{' '}
                                                                    Clear All
                                                                </button>
                                                            </div>
                                                        </div>

                                                        {setup.tables.length > 0 ? (
                                                            <div className="space-y-2">
                                                                {setup.tables.map((tbl) => {
                                                                    const isTableOpen = Boolean(
                                                                        expandedTables[tbl._tableKey]
                                                                    );
                                                                    const checkedCols = tbl.columns.filter(
                                                                        (c) => c.checked
                                                                    ).length;

                                                                    return (
                                                                        <div
                                                                            key={tbl._tableKey}
                                                                            className="bg-card border border-border rounded-lg overflow-hidden"
                                                                        >
                                                                            <div
                                                                                onClick={() =>
                                                                                    toggleTableExpand(
                                                                                        tbl._tableKey
                                                                                    )
                                                                                }
                                                                                className="flex items-center justify-between px-3.5 py-2.5 hover:bg-muted/40 transition cursor-pointer"
                                                                            >
                                                                                <div className="flex items-center gap-2.5">
                                                                                    <input
                                                                                        type="checkbox"
                                                                                        checked={tbl.checked}
                                                                                        onClick={(e) =>
                                                                                            e.stopPropagation()
                                                                                        }
                                                                                        onChange={(e) =>
                                                                                            handleToggleTableCheckbox(
                                                                                                e,
                                                                                                setup._setupKey,
                                                                                                tbl._tableKey
                                                                                            )
                                                                                        }
                                                                                        className="w-4 h-4 rounded accent-amber-600 cursor-pointer"
                                                                                    />
                                                                                    {isTableOpen ? (
                                                                                        <ChevronDown className="w-3.5 h-3.5 text-amber-500" />
                                                                                    ) : (
                                                                                        <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" />
                                                                                    )}
                                                                                    <Table2 className="w-3.5 h-3.5 text-amber-500" />
                                                                                    <span className="font-semibold text-foreground">
                                                                                        {tbl.tableName}
                                                                                    </span>
                                                                                </div>

                                                                                <span className="text-[11px] text-muted-foreground">
                                                                                    {checkedCols}/{tbl.columns.length}{' '}
                                                                                    columns active
                                                                                </span>
                                                                            </div>

                                                                            {isTableOpen && (
                                                                                <div className="px-4 py-3 bg-muted/30 border-t border-border">
                                                                                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground mb-2">
                                                                                        <Columns3 className="w-3.5 h-3.5 text-sky-500" />
                                                                                        <span>
                                                                                            Columns (Toggle to edit):
                                                                                        </span>
                                                                                    </div>

                                                                                    {tbl.columns.length > 0 ? (
                                                                                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                                                                                            {tbl.columns.map(
                                                                                                (col, cIdx) => (
                                                                                                    <label
                                                                                                        key={`${tbl._tableKey}-col-${cIdx}`}
                                                                                                        className="flex items-center gap-2 px-2.5 py-1.5 rounded-md bg-card border border-border text-xs cursor-pointer hover:border-amber-500/50 transition"
                                                                                                    >
                                                                                                        <input
                                                                                                            type="checkbox"
                                                                                                            checked={
                                                                                                                col.checked
                                                                                                            }
                                                                                                            onChange={(
                                                                                                                e
                                                                                                            ) =>
                                                                                                                handleToggleColumnCheckbox(
                                                                                                                    e,
                                                                                                                    setup._setupKey,
                                                                                                                    tbl._tableKey,
                                                                                                                    cIdx
                                                                                                                )
                                                                                                            }
                                                                                                            className="w-3.5 h-3.5 rounded accent-amber-600 cursor-pointer"
                                                                                                        />
                                                                                                        <span className="font-mono text-[11px] text-foreground truncate">
                                                                                                            {col.name}
                                                                                                        </span>
                                                                                                    </label>
                                                                                                )
                                                                                            )}
                                                                                        </div>
                                                                                    ) : (
                                                                                        <p className="text-[11px] text-muted-foreground">
                                                                                            No column metadata stored for this table.
                                                                                        </p>
                                                                                    )}
                                                                                </div>
                                                                            )}
                                                                        </div>
                                                                    );
                                                                })}
                                                            </div>
                                                        ) : (
                                                            <p className="text-xs text-muted-foreground py-2">
                                                                No tables found in this setup record.
                                                            </p>
                                                        )}
                                                    </td>
                                                </tr>
                                            )}
                                        </React.Fragment>
                                    );
                                })
                            ) : (
                                <tr>
                                    <td colSpan="5" className="p-8 text-center text-muted-foreground">
                                        No database setups found. Connect a database or sheet first.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {inspectSetup && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
                    <div className="bg-card border border-border w-full max-w-xl rounded-2xl p-5 shadow-2xl space-y-3">
                        <div className="flex justify-between items-center border-b border-border pb-2.5">
                            <div className="text-xs font-bold text-foreground">
                                {inspectSetup.dbName || inspectSetup.sourceName} — Setup Payload
                            </div>
                            <button
                                type="button"
                                onClick={() => setInspectSetup(null)}
                                className="p-1 rounded-lg bg-muted text-foreground cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                        <pre className="bg-background border border-border rounded-xl p-3 text-[11px] font-mono overflow-auto max-h-80 text-foreground">
                            {JSON.stringify(inspectSetup, null, 2)}
                        </pre>
                    </div>
                </div>
            )}
        </div>
    );
}

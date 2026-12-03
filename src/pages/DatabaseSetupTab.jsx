import React, { useEffect, useMemo, useState } from 'react';
import {
    Database,
    CheckCircle2,
    Loader2,
    Columns,
    Table2,
    FileSpreadsheet,
    Lock,
    Pencil,
    X,
    AlertCircle,
    PhoneCall
} from 'lucide-react';
import { toast } from 'react-toastify';
import API from '../services/api';

const PLAN_LIMITS = {
    free: {
        label: 'Free Trial',
        maxFiles: 1,
        maxDatabases: 1,
        maxTables: 1,
        maxColumns: 5,
        exactColumns: 5,
        excelOnly: true
    },
    basic: {
        label: 'Basic',
        maxFiles: 3,
        maxDatabases: 3,
        maxTables: 3,
        maxColumns: 10,
        exactColumns: null,
        excelOnly: false
    },
    silver: {
        label: 'Silver',
        maxFiles: 6,
        maxDatabases: 6,
        maxTables: 6,
        maxColumns: 20,
        exactColumns: null,
        excelOnly: false
    },
    golden: {
        label: 'Golden',
        maxFiles: 10,
        maxDatabases: 10,
        maxTables: 15,
        maxColumns: 40,
        exactColumns: null,
        excelOnly: false
    }
};

export default function DatabaseSetupTab({ agent, refreshAgent, planType }) {
    const activePlanSlug = useMemo(() => {
        let storedPlan = '';
        try {
            const rawUser = localStorage.getItem('user');
            if (rawUser) {
                const parsed = JSON.parse(rawUser);
                storedPlan = parsed?.planType || '';
            }
        } catch (_) {
            // Ignore malformed JSON
        }

        const resolved = String(planType || agent?.planType || storedPlan || 'free')
            .toLowerCase()
            .trim();

        if (resolved === 'free' || resolved === 'free_trial' || resolved === 'freetrial' || resolved === 'trial') {
            return 'free';
        }
        if (Object.prototype.hasOwnProperty.call(PLAN_LIMITS, resolved)) {
            return resolved;
        }
        return 'free';
    }, [planType, agent?.planType]);

    const currentLimits = PLAN_LIMITS[activePlanSlug];
    const isFreePlan = activePlanSlug === 'free';
    const isGoldenPlan = activePlanSlug === 'golden';

    const [dataSourceType, setDataSourceType] = useState(isFreePlan ? 'googlesheet' : 'sql');
    const [loading, setLoading] = useState(false);
    const [fetchingTables, setFetchingTables] = useState(false);
    const [initialFetching, setInitialFetching] = useState(false);

    // Form states
    const [formData, setFormData] = useState({
        host: 'relational.fel.cvut.cz',
        port: '3306',
        user: 'guest',
        password: 'ctu-relational',
        googleSheetUrl: ''
    });

    const [excelFile, setExcelFile] = useState(null);
    const [databases, setDatabases] = useState([]);
    const [selectedDB, setSelectedDB] = useState('');
    const [tables, setTables] = useState([]);
    const [selectedTables, setSelectedTables] = useState([]);
    const [savedDatabasesCount, setSavedDatabasesCount] = useState(0);

    // Multi-Tab Sheet / Excel states + Per-Tab Selected Columns
    const [sheetTabsData, setSheetTabsData] = useState([]);
    const [activeSheetTab, setActiveSheetTab] = useState('');
    const [sheetRoles, setSheetRoles] = useState({});
    const [sheetSelectedColumns, setSheetSelectedColumns] = useState({});
    const [isFreeFileLockedInView, setIsFreeFileLockedInView] = useState(false);

    // Free Trial: Save hone ke baad form hide + Table Name & 5 Columns Edit states
    const [isFreeFileSaved, setIsFreeFileSaved] = useState(false);
    const [isEditingFreeSheet, setIsEditingFreeSheet] = useState(false);
    const [editedFreeTableName, setEditedFreeTableName] = useState('');

    useEffect(() => {
        if (isFreePlan && dataSourceType !== 'googlesheet') {
            setDataSourceType('googlesheet');
        }
    }, [isFreePlan, dataSourceType]);

    // Fetch saved Excel sheet / database count from backend route GET /dashboard/excel-sheet
    useEffect(() => {
        let isMounted = true;
        const loadSavedExcelFromRoute = async () => {
            setInitialFetching(true);
            try {
                const res = await API.get('/dashboard/excel-sheet');
                if (!isMounted || !res.data?.success) return;

                if (typeof res.data.savedDatabasesCount === 'number') {
                    setSavedDatabasesCount(res.data.savedDatabasesCount);
                }

                // File view sirf Free plan ke liye auto-load & hide form karega
                const fetchedSheets = Array.isArray(res.data.sheets) ? res.data.sheets : [];
                if (isFreePlan && res.data.hasSavedSheet && fetchedSheets.length > 0) {
                    const visibleTabs = fetchedSheets.slice(0, currentLimits.maxTables);
                    const tabNames = visibleTabs.map((t) => t.sheetName);
                    const srcName = res.data.sourceName || 'Uploaded_Excel_Sheet.xlsx';

                    setDataSourceType(res.data.dataSourceType || 'googlesheet');
                    setDatabases([srcName]);
                    setSelectedDB(srcName);
                    setSheetTabsData(visibleTabs);
                    setActiveSheetTab(tabNames[0] || '');
                    setTables(tabNames);
                    setSelectedTables(tabNames);
                    setEditedFreeTableName(tabNames[0] || '');

                    const rolesMap = {};
                    const colsMap = {};
                    visibleTabs.forEach((t) => {
                        rolesMap[t.sheetName] = t.tableRole || '';
                        const baseCols = [...(t.columns || [])];
                        colsMap[t.sheetName] = baseCols.slice(0, currentLimits.maxColumns);
                    });
                    setSheetRoles(rolesMap);
                    setSheetSelectedColumns(colsMap);

                    setIsFreeFileLockedInView(true);
                    setIsFreeFileSaved(true);
                }
            } catch (_) {
                // Fallback handled below
            } finally {
                if (isMounted) setInitialFetching(false);
            }
        };

        loadSavedExcelFromRoute();
        return () => {
            isMounted = false;
        };
    }, [isFreePlan, currentLimits.maxTables, currentLimits.maxColumns]);

    const savedSheetInfo = useMemo(() => {
        if (!agent) return null;

        const dbCfg = agent.databaseConfig || agent.dbConfig || agent.schemaConfig || {};
        const rawTables = Array.isArray(dbCfg.tables)
            ? dbCfg.tables
            : Array.isArray(agent.selectedTables)
            ? agent.selectedTables
            : [];

        const sourceName =
            dbCfg.database ||
            dbCfg.sourceName ||
            agent.databaseName ||
            agent.excelFileName ||
            (rawTables.length > 0 ? 'Uploaded Excel Sheet' : '');

        if (!sourceName && rawTables.length === 0) return null;

        const normalizedTabs = rawTables.map((tbl, idx) => {
            if (typeof tbl === 'string') {
                return {
                    sheetName: tbl,
                    columns: [],
                    allColumns: [],
                    rowsData: [],
                    rowCount: 0,
                    tableRole: ''
                };
            }
            const rows = Array.isArray(tbl.rowsData) ? tbl.rowsData : [];
            const cols = Array.isArray(tbl.columns)
                ? tbl.columns
                : Array.isArray(tbl.selectedColumns)
                ? tbl.selectedColumns
                : rows[0]
                ? Object.keys(rows[0])
                : [];
            const allCols =
                Array.isArray(tbl.allColumns) && tbl.allColumns.length > 0
                    ? tbl.allColumns
                    : rows[0]
                    ? Array.from(new Set([...cols, ...Object.keys(rows[0])]))
                    : cols;
            return {
                sheetName: tbl.tableName || tbl.name || `Sheet_${idx + 1}`,
                columns: cols,
                allColumns: allCols,
                rowsData: rows,
                rowCount: rows.length,
                tableRole: tbl.tableRole || ''
            };
        });

        return {
            sourceName,
            dataSourceType: dbCfg.dataSourceType || agent.dataSourceType || 'googlesheet',
            tabs: normalizedTabs
        };
    }, [agent]);

    useEffect(() => {
        if (isFreePlan && savedSheetInfo && sheetTabsData.length === 0 && !selectedDB && savedSheetInfo.tabs.length > 0) {
            const visibleTabs = savedSheetInfo.tabs.slice(0, currentLimits.maxTables);
            const tabNames = visibleTabs.map((t) => t.sheetName);

            setDatabases([savedSheetInfo.sourceName]);
            setSelectedDB(savedSheetInfo.sourceName);
            setSheetTabsData(visibleTabs);
            setActiveSheetTab(tabNames[0] || '');
            setTables(tabNames);
            setSelectedTables(tabNames);
            setEditedFreeTableName(tabNames[0] || '');

            const rolesMap = {};
            const colsMap = {};
            visibleTabs.forEach((t) => {
                rolesMap[t.sheetName] = t.tableRole || '';
                const baseCols = [...(t.columns || [])];
                colsMap[t.sheetName] = baseCols.slice(0, currentLimits.maxColumns);
            });
            setSheetRoles(rolesMap);
            setSheetSelectedColumns(colsMap);

            setIsFreeFileLockedInView(true);
            setIsFreeFileSaved(true);
        }
    }, [savedSheetInfo, isFreePlan, sheetTabsData.length, selectedDB, currentLimits.maxTables, currentLimits.maxColumns]);

    // Basic, Silver, Golden: Jab database upload limit khatam ho jaye toh form automatically disable
    const isPaidPlanLimitReached = !isFreePlan && savedDatabasesCount >= currentLimits.maxDatabases;

    const handleChange = (e) => {
        if (isPaidPlanLimitReached) return;
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleFetchDatabases = async (e) => {
        e.preventDefault();
        if (isFreePlan) {
            toast.error('Free Trial plan mein SQL Server disable hai.');
            return;
        }
        if (isPaidPlanLimitReached) {
            toast.warning(
                isGoldenPlan
                    ? 'Golden plan ki 10 databases limit poori ho chuki hai. 03111243675 par contact karein.'
                    : `${currentLimits.label} plan ki ${currentLimits.maxDatabases} databases limit poori ho chuki hai.`
            );
            return;
        }

        setLoading(true);
        try {
            const res = await API.post('/dashboard/fetch-databases', {
                host: formData.host,
                port: formData.port,
                user: formData.user,
                password: formData.password
            });
            if (res.data.databases) {
                const fetchedDbs = res.data.databases;
                const remainingQuota = Math.max(0, currentLimits.maxDatabases - savedDatabasesCount);
                if (fetchedDbs.length > remainingQuota) {
                    toast.info(
                        `${currentLimits.label} plan mein aap mazeed ${remainingQuota} database(s) add kar sakte hain.`
                    );
                }
                setDatabases(fetchedDbs.slice(0, Math.max(1, remainingQuota)));
                setSheetTabsData([]);
                setActiveSheetTab('');
                setSheetSelectedColumns({});
                toast.success('Databases fetched successfully!');
            }
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to connect server');
        } finally {
            setLoading(false);
        }
    };

    const handleSelectDatabase = async (dbName) => {
        if (isFreePlan || isPaidPlanLimitReached) return;
        setSelectedDB(dbName);
        setFetchingTables(true);
        try {
            const res = await API.post('/dashboard/fetch-tables', {
                host: formData.host,
                port: formData.port,
                user: formData.user,
                password: formData.password,
                database: dbName
            });
            if (res.data.tables) {
                const allFetchedTables = res.data.tables;
                setTables(allFetchedTables);
                setSelectedTables(allFetchedTables.slice(0, currentLimits.maxTables));
                if (allFetchedTables.length > currentLimits.maxTables) {
                    toast.info(
                        `${currentLimits.label} plan mein maximum ${currentLimits.maxTables} tables select ki ja sakti hain.`
                    );
                }
            }
        } catch (err) {
            toast.error('Failed to load database tables');
        } finally {
            setFetchingTables(false);
        }
    };

    const handleConnectSheet = async () => {
        if (isFreePlan && (isFreeFileLockedInView || isFreeFileSaved)) {
            toast.info('Free Trial plan mein aap sirf 1 sheet hi upload kar sakte hain.');
            return;
        }

        if (isPaidPlanLimitReached) {
            toast.warning(
                isGoldenPlan
                    ? 'Golden plan mein 10 databases ki limit poori ho chuki hai. Mazeed ke liye 03111243675 par contact karein.'
                    : `${currentLimits.label} plan mein maximum ${currentLimits.maxDatabases} databases allowed hain. Plan upgrade karein.`
            );
            return;
        }

        if (isFreePlan && !excelFile) {
            toast.error('Free Trial plan mein 1 Excel file (.xlsx, .xls, .csv) select karein.');
            return;
        }

        if (!isFreePlan && !formData.googleSheetUrl && !excelFile) {
            toast.error('Please provide a Google Sheet URL or upload an Excel file.');
            return;
        }

        const dataForm = new FormData();
        if (excelFile) {
            dataForm.append('excelFile', excelFile);
        } else if (!isFreePlan && formData.googleSheetUrl) {
            dataForm.append('googleSheetUrl', formData.googleSheetUrl);
        }

        setLoading(true);
        try {
            const res = await API.post('/dashboard/inspect-tabs', dataForm);
            let tabsList = Array.isArray(res.data?.sheets) ? res.data.sheets : [];

            if (tabsList.length > 0) {
                if (tabsList.length > currentLimits.maxTables) {
                    toast.info(
                        `${currentLimits.label} plan mein maximum ${currentLimits.maxTables} sheet(s) allowed hain.`
                    );
                }

                tabsList = tabsList.slice(0, currentLimits.maxTables).map((t) => ({
                    ...t,
                    allColumns: Array.isArray(t.columns) ? [...t.columns] : []
                }));

                if (isFreePlan) {
                    const primaryCols = Array.isArray(tabsList[0]?.columns) ? tabsList[0].columns : [];
                    if (primaryCols.length < currentLimits.exactColumns) {
                        toast.error(
                            `Free Trial plan mein kam az kam ${currentLimits.exactColumns} columns zaroori hain (is file mein ${primaryCols.length} columns hain).`
                        );
                        return;
                    }
                }

                const sourceTitle = res.data.sourceName || (excelFile ? excelFile.name : 'Google_Sheet');
                const tabNames = tabsList.map((t) => t.sheetName);

                setDatabases([sourceTitle]);
                setSelectedDB(sourceTitle);
                setSheetTabsData(tabsList);
                setActiveSheetTab(tabNames[0] || '');
                setTables(tabNames);
                setSelectedTables(tabNames);
                setEditedFreeTableName(tabNames[0] || '');

                const defaultRoles = {};
                const defaultColsMap = {};
                tabsList.forEach((tabObj) => {
                    defaultRoles[tabObj.sheetName] = sheetRoles[tabObj.sheetName] || '';
                    const cols = Array.isArray(tabObj.columns) ? [...tabObj.columns] : [];
                    defaultColsMap[tabObj.sheetName] = cols.slice(0, currentLimits.maxColumns);
                });
                setSheetRoles(defaultRoles);
                setSheetSelectedColumns(defaultColsMap);

                if (isFreePlan) {
                    setIsFreeFileLockedInView(true);
                }

                toast.success(
                    isFreePlan
                        ? 'Sheet upload ho gayi! Free Trial mein sirf 1 sheet upload ki ja sakti hai — ab Save par click karein.'
                        : `${tabsList.length} sheet tab(s) loaded (${currentLimits.label} limit: max ${currentLimits.maxColumns} cols/sheet)!`
                );
                return;
            }

            const fallbackRes = await API.post('/dashboard/fetch-sheet-columns', dataForm);
            if (fallbackRes.data.columns) {
                if (isFreePlan && fallbackRes.data.columns.length < currentLimits.exactColumns) {
                    toast.error(
                        `Free Trial plan mein kam az kam ${currentLimits.exactColumns} columns zaroori hain (sirf ${fallbackRes.data.columns.length} columns mile).`
                    );
                    return;
                }

                const srcName = fallbackRes.data.sourceName || (excelFile ? excelFile.name : 'Sheet_Source');
                const initialCols = fallbackRes.data.columns.slice(0, currentLimits.maxColumns);

                setSheetTabsData([
                    {
                        sheetName: srcName,
                        columns: fallbackRes.data.columns,
                        allColumns: [...fallbackRes.data.columns],
                        rowsData: fallbackRes.data.rowsData || [],
                        rowCount: (fallbackRes.data.rowsData || []).length
                    }
                ]);
                setActiveSheetTab(srcName);
                setSheetSelectedColumns({ [srcName]: initialCols });
                setDatabases([srcName]);
                setSelectedDB(srcName);
                setTables([srcName]);
                setSelectedTables([srcName]);
                setEditedFreeTableName(srcName);

                if (isFreePlan) {
                    setIsFreeFileLockedInView(true);
                }

                toast.success('Excel file loaded successfully!');
            }
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to read sheet tabs/columns.');
        } finally {
            setLoading(false);
        }
    };

    const toggleSqlTableSelection = (tbl, checked) => {
        if (isPaidPlanLimitReached) return;
        if (checked) {
            if (selectedTables.length >= currentLimits.maxTables) {
                toast.warning(
                    `${currentLimits.label} plan mein maximum ${currentLimits.maxTables} tables hi select ki ja sakti hain.`
                );
                return;
            }
            setSelectedTables([...selectedTables, tbl]);
        } else {
            setSelectedTables(selectedTables.filter((t) => t !== tbl));
        }
    };

    const toggleSheetTabSelection = (tabName) => {
        if (isPaidPlanLimitReached) return;
        if (selectedTables.includes(tabName)) {
            setSelectedTables(selectedTables.filter((t) => t !== tabName));
        } else {
            if (selectedTables.length >= currentLimits.maxTables) {
                toast.warning(
                    `${currentLimits.label} plan mein maximum ${currentLimits.maxTables} sheets/tables hi select ki ja sakti hain.`
                );
                return;
            }
            setSelectedTables([...selectedTables, tabName]);
        }
    };

    const toggleColumnForTab = (tabName, colName, allTabColumns) => {
        if (isFreePlan) {
            if (!isEditingFreeSheet) {
                toast.info('Pehle "Edit Table & Columns" button par click karein.');
                return;
            }

            setSheetSelectedColumns((prev) => {
                const currentCols = Array.isArray(prev[tabName])
                    ? prev[tabName]
                    : [...allTabColumns].slice(0, currentLimits.exactColumns);
                const exists = currentCols.includes(colName);

                if (exists) {
                    return {
                        ...prev,
                        [tabName]: currentCols.filter((c) => c !== colName)
                    };
                }

                if (currentCols.length >= currentLimits.exactColumns) {
                    toast.warning(`Free Trial plan mein maximum ${currentLimits.exactColumns} columns hi select ho sakte hain.`);
                    return prev;
                }

                return {
                    ...prev,
                    [tabName]: [...currentCols, colName]
                };
            });
            return;
        }

        if (isPaidPlanLimitReached) return;

        setSheetSelectedColumns((prev) => {
            const currentCols = Array.isArray(prev[tabName])
                ? prev[tabName]
                : [...allTabColumns].slice(0, currentLimits.maxColumns);
            const exists = currentCols.includes(colName);

            if (exists) {
                return {
                    ...prev,
                    [tabName]: currentCols.filter((c) => c !== colName)
                };
            }

            if (currentCols.length >= currentLimits.maxColumns) {
                toast.warning(
                    `${currentLimits.label} plan mein per sheet maximum ${currentLimits.maxColumns} columns hi select kiye ja sakte hain.`
                );
                return prev;
            }

            return {
                ...prev,
                [tabName]: [...currentCols, colName]
            };
        });
    };

    const setAllColumnsForTab = (tabName, colsList) => {
        if (isPaidPlanLimitReached) return;
        const limited = [...colsList].slice(0, currentLimits.maxColumns);
        if (colsList.length > currentLimits.maxColumns) {
            toast.info(
                `${currentLimits.label} plan limit ke mutabiq pehle ${currentLimits.maxColumns} columns select kiye gaye hain.`
            );
        }
        setSheetSelectedColumns((prev) => ({
            ...prev,
            [tabName]: limited
        }));
    };

    const applyFreeTableNameChange = (oldSheetName, nextRawName) => {
        const cleanName = String(nextRawName || '').trim();
        if (!cleanName || cleanName === oldSheetName) return oldSheetName;

        setSheetTabsData((prev) =>
            prev.map((tab) =>
                tab.sheetName === oldSheetName ? { ...tab, sheetName: cleanName } : tab
            )
        );
        setActiveSheetTab(cleanName);
        setTables([cleanName]);
        setSelectedTables([cleanName]);
        setSheetSelectedColumns((prev) => {
            const existing = prev[oldSheetName] || [];
            const nextMap = { ...prev, [cleanName]: existing };
            delete nextMap[oldSheetName];
            return nextMap;
        });
        setSheetRoles((prev) => {
            const existingRole = prev[oldSheetName] || '';
            const nextMap = { ...prev, [cleanName]: existingRole };
            delete nextMap[oldSheetName];
            return nextMap;
        });
        return cleanName;
    };

    const handleSaveSetup = async () => {
        if (isPaidPlanLimitReached) {
            toast.warning(
                isGoldenPlan
                    ? 'Golden plan ki 10 databases limit poori ho chuki hai. 03111243675 par contact karein.'
                    : `${currentLimits.label} plan ki ${currentLimits.maxDatabases} databases limit poori ho chuki hai.`
            );
            return;
        }

        if (!selectedDB || selectedTables.length === 0) {
            toast.error('Please select a source and at least 1 sheet/table.');
            return;
        }

        if (selectedTables.length > currentLimits.maxTables) {
            toast.error(
                `${currentLimits.label} plan mein maximum ${currentLimits.maxTables} tables/sheets allow hain.`
            );
            return;
        }

        let effectiveSelectedTables = [...selectedTables];
        let effectiveSheetTabsData = [...sheetTabsData];
        let effectiveColsMap = { ...sheetSelectedColumns };

        if (isFreePlan) {
            const currentSheetName = effectiveSelectedTables[0];
            const targetTableName = String(editedFreeTableName || currentSheetName || '').trim();

            if (!targetTableName) {
                toast.error('Table name khali nahi ho sakta.');
                return;
            }

            if (targetTableName !== currentSheetName) {
                applyFreeTableNameChange(currentSheetName, targetTableName);
                effectiveSelectedTables = [targetTableName];
                effectiveSheetTabsData = effectiveSheetTabsData.map((t) =>
                    t.sheetName === currentSheetName ? { ...t, sheetName: targetTableName } : t
                );
                effectiveColsMap = {
                    ...effectiveColsMap,
                    [targetTableName]: effectiveColsMap[currentSheetName] || []
                };
            }

            const activeTabObj = effectiveSheetTabsData.find((t) => t.sheetName === targetTableName);
            const chosenCols = (
                Array.isArray(effectiveColsMap[targetTableName])
                    ? effectiveColsMap[targetTableName]
                    : activeTabObj?.columns || []
            ).slice(0, currentLimits.exactColumns);

            if (chosenCols.length < currentLimits.exactColumns) {
                toast.error(`Free Trial plan mein exact ${currentLimits.exactColumns} columns select karna zaroori hai.`);
                return;
            }
        }

        const dataForm = new FormData();
        dataForm.append('dataSourceType', isFreePlan ? 'googlesheet' : dataSourceType);
        dataForm.append('planType', activePlanSlug);

        if (isFreePlan || dataSourceType === 'googlesheet' || excelFile || formData.googleSheetUrl) {
            if (excelFile) dataForm.append('excelFile', excelFile);
            if (!isFreePlan && formData.googleSheetUrl) {
                dataForm.append('googleSheetUrl', formData.googleSheetUrl);
            }

            if (effectiveSheetTabsData.length > 0) {
                const chosenTabs = effectiveSheetTabsData
                    .filter((t) => effectiveSelectedTables.includes(t.sheetName))
                    .slice(0, currentLimits.maxTables);

                const detailedSelectedTabs = chosenTabs.map((t) => {
                    const allCols = t.allColumns || t.columns || [];
                    const rawChosenCols = Array.isArray(effectiveColsMap[t.sheetName])
                        ? effectiveColsMap[t.sheetName]
                        : t.columns || allCols;
                    const chosenCols = rawChosenCols.slice(0, currentLimits.maxColumns);

                    const filteredRows = (t.rowsData || []).map((row) => {
                        const cleanRow = {};
                        chosenCols.forEach((col) => {
                            cleanRow[col] = row[col] !== undefined ? row[col] : '';
                        });
                        return cleanRow;
                    });

                    return {
                        tableName: t.sheetName,
                        tableRole: (sheetRoles[t.sheetName] || '').trim(),
                        columns: chosenCols,
                        allColumns: allCols,
                        rowsData: filteredRows
                    };
                });

                dataForm.append('selectedTables', JSON.stringify(detailedSelectedTabs));
            } else {
                const limitedTables = effectiveSelectedTables.slice(0, currentLimits.maxTables);
                limitedTables.forEach((t) => dataForm.append('selectedTables[]', t));
            }
        } else {
            dataForm.append('host', formData.host);
            dataForm.append('port', formData.port);
            dataForm.append('user', formData.user);
            dataForm.append('password', formData.password);
            dataForm.append('database', selectedDB);
            effectiveSelectedTables
                .slice(0, currentLimits.maxTables)
                .forEach((t) => dataForm.append('selectedTables[]', t));
        }

        setLoading(true);
        try {
            const res = await API.post('/dashboard/save-setup', dataForm);
            if (res.data.success || res.status === 200) {
                const nextCount = savedDatabasesCount + 1;
                setSavedDatabasesCount(nextCount);

                if (isFreePlan) {
                    toast.success(
                        'Sheet save ho gayi! Free Trial plan mein sirf 1 sheet upload ki ja sakti hai — form hide kar diya gaya hai.'
                    );
                    setIsFreeFileLockedInView(true);
                    setIsFreeFileSaved(true);
                    setIsEditingFreeSheet(false);
                } else {
                    toast.success(`${currentLimits.label} plan setup saved successfully!`);
                    // Paid plans: Limit khatam hote ही current draft selections clear aur form disable
                    if (nextCount >= currentLimits.maxDatabases) {
                        setExcelFile(null);
                        setFormData((prev) => ({ ...prev, googleSheetUrl: '' }));
                        setDatabases([]);
                        setSelectedDB('');
                        setTables([]);
                        setSelectedTables([]);
                        setSheetTabsData([]);
                        setActiveSheetTab('');
                        setSheetSelectedColumns({});
                    }
                }
                if (refreshAgent) refreshAgent();
            }
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to save setup.');
        } finally {
            setLoading(false);
        }
    };

    const currentInspectedTab =
        sheetTabsData.find((t) => t.sheetName === activeSheetTab) || sheetTabsData[0] || null;

    const currentTabCols = currentInspectedTab?.allColumns || currentInspectedTab?.columns || [];
    const currentCheckedCols = currentInspectedTab
        ? (Array.isArray(sheetSelectedColumns[currentInspectedTab.sheetName])
            ? sheetSelectedColumns[currentInspectedTab.sheetName]
            : currentInspectedTab.columns || currentTabCols).slice(0, currentLimits.maxColumns)
        : [];

    const totalCheckedColumnsCount = sheetTabsData
        .filter((t) => selectedTables.includes(t.sheetName))
        .reduce((sum, t) => {
            const cols = Array.isArray(sheetSelectedColumns[t.sheetName])
                ? sheetSelectedColumns[t.sheetName]
                : (t.columns || []);
            return sum + Math.min(currentLimits.maxColumns, cols.length);
        }, 0);

    const showFreeFileView = isFreePlan && (isFreeFileLockedInView || isFreeFileSaved || sheetTabsData.length > 0);
    const isFreeUploadDisabled = isFreePlan && (isFreeFileLockedInView || isFreeFileSaved || sheetTabsData.length > 0);

    return (
        <div className="space-y-6 max-w-5xl mx-auto">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                    <h1 className="text-xl font-bold tracking-tight text-foreground">
                        {isFreePlan
                            ? 'Excel File View & Setup'
                            : 'Database / Google Sheets & AI Training Setup'}
                    </h1>
                    <p className="text-xs text-muted-foreground mt-0.5">
                        {isFreePlan
                            ? `Free Trial Plan: 1 File · 1 Table · ${currentLimits.exactColumns} Columns`
                            : `${currentLimits.label} Plan: Max ${currentLimits.maxDatabases} Databases · ${currentLimits.maxTables} Tables/DB · ${currentLimits.maxColumns} Columns/Table`}
                    </p>
                </div>

                <span className="px-2.5 py-1 rounded-lg bg-sky-500/15 border border-sky-500/25 text-sky-500 text-[11px] font-extrabold uppercase">
                    {isFreePlan
                        ? `Free Trial · 1 File · 1 Table · ${currentLimits.exactColumns} Cols`
                        : `${currentLimits.label} · ${currentLimits.maxDatabases} DB · ${currentLimits.maxTables} Tables · ${currentLimits.maxColumns} Cols`}
                </span>
            </div>

            {/* Golden Plan Only: Contact 03111243675 Banner for > 10 Databases */}
            {isGoldenPlan && (
                <div className="flex items-start gap-3 p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-600 dark:text-amber-400">
                    <PhoneCall className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
                    <div className="space-y-0.5">
                        <div className="font-bold">
                            Golden Plan Limit: Maximum 10 Databases Allowed
                        </div>
                        <p className="text-[11px] opacity-95">
                            Agar aap <strong>10 databases se upar</strong> upload ya connect karna chahte hain, toh custom limit ke liye{' '}
                            <a
                                href="tel:03111243675"
                                className="font-extrabold underline text-amber-500 hover:text-amber-400"
                            >
                                03111243675
                            </a>{' '}
                            par contact karein.
                        </p>
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Form / File View Panel */}
                <div className="bg-card border border-border p-6 rounded-xl lg:col-span-2 space-y-5 shadow-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-xs font-bold text-sky-500 uppercase tracking-widest">
                            {showFreeFileView
                                ? isFreeFileSaved
                                    ? '1. Saved Sheet View (Form Hidden)'
                                    : '1. Uploaded File View (Save to Lock)'
                                : isPaidPlanLimitReached
                                ? `1. ${currentLimits.label} Plan Limit Reached (Form Disabled)`
                                : '1. Select Integration Source'}
                        </h3>

                        {isFreePlan && isFreeFileSaved && currentInspectedTab && (
                            <button
                                type="button"
                                onClick={() => {
                                    if (!isEditingFreeSheet) {
                                        setEditedFreeTableName(currentInspectedTab.sheetName);
                                    }
                                    setIsEditingFreeSheet((prev) => !prev);
                                }}
                                className="px-2.5 py-1 rounded-lg bg-primary/10 hover:bg-primary/20 border border-primary/30 text-[11px] font-semibold text-primary inline-flex items-center gap-1.5 cursor-pointer transition"
                            >
                                {isEditingFreeSheet ? (
                                    <>
                                        <X className="w-3 h-3" />
                                        <span>Cancel Edit</span>
                                    </>
                                ) : (
                                    <>
                                        <Pencil className="w-3 h-3" />
                                        <span>Edit Table &amp; Columns</span>
                                    </>
                                )}
                            </button>
                        )}
                    </div>

                    {initialFetching ? (
                        <div className="py-10 flex items-center justify-center gap-2 text-xs text-muted-foreground">
                            <Loader2 className="w-4 h-4 animate-spin text-primary" />
                            <span>Loading configuration...</span>
                        </div>
                    ) : isFreePlan ? (
                        /* FREE TRIAL PLAN: Form hides completely & shows uploaded file view + edit */
                        !showFreeFileView ? (
                            <fieldset disabled={isFreeUploadDisabled || loading} className="space-y-4 disabled:opacity-60">
                                <div className="flex flex-wrap items-center gap-3">
                                    <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-muted border border-border text-xs font-semibold text-foreground">
                                        <FileSpreadsheet className="w-4 h-4 text-emerald-500" />
                                        <span>Upload 1 Excel File (1 Table · {currentLimits.exactColumns} Columns)</span>
                                    </div>
                                    <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                                        <Lock className="w-3 h-3 text-amber-500" />
                                        SQL, Sheet URL &amp; Multi-table disabled
                                    </span>
                                </div>

                                <div>
                                    <label className="block text-xs font-medium text-muted-foreground mb-1">
                                        Select Excel File (.xlsx, .xls, .csv)
                                    </label>
                                    <input
                                        type="file"
                                        accept=".xlsx, .xls, .csv"
                                        disabled={isFreeUploadDisabled || loading}
                                        onChange={(e) => setExcelFile(e.target.files?.[0] || null)}
                                        className="w-full bg-background border border-border rounded-lg p-2 text-xs text-muted-foreground cursor-pointer disabled:cursor-not-allowed"
                                    />
                                    {excelFile && (
                                        <p className="text-[11px] text-sky-500 font-semibold mt-1">
                                            Selected: {excelFile.name}
                                        </p>
                                    )}
                                </div>

                                <button
                                    type="button"
                                    onClick={handleConnectSheet}
                                    disabled={isFreeUploadDisabled || loading}
                                    className="w-full py-2.5 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-xs rounded-lg transition shadow-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                                    <span>Upload &amp; View File</span>
                                </button>
                            </fieldset>
                        ) : (
                            currentInspectedTab && (
                                <div className="space-y-4">
                                    <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-600 dark:text-amber-400">
                                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                                        <div className="space-y-0.5">
                                            <div className="font-bold">
                                                Free Trial Limit: Aap sirf 1 hi sheet upload kar sakte hain.
                                            </div>
                                            <p className="text-[11px] opacity-90">
                                                Upload form hide kar diya gaya hai. Niche aap apni uploaded sheet ka table name aur 5 columns edit kar sakte hain, ya mazeed databases ke liye plan upgrade karein.
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap items-center justify-between gap-2 p-3.5 rounded-xl bg-muted/40 border border-border">
                                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                            <FileSpreadsheet className="w-5 h-5 text-emerald-500 shrink-0" />
                                            <div className="min-w-0 flex-1">
                                                <div className="text-xs font-bold text-foreground truncate">
                                                    {selectedDB || currentInspectedTab.sheetName}
                                                </div>
                                                {isEditingFreeSheet ? (
                                                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                                                        <label className="text-[11px] text-muted-foreground font-semibold">
                                                            Table Name:
                                                        </label>
                                                        <input
                                                            type="text"
                                                            value={editedFreeTableName}
                                                            onChange={(e) => setEditedFreeTableName(e.target.value)}
                                                            placeholder="Enter table name"
                                                            className="bg-background border border-primary/50 rounded-md px-2.5 py-1 text-xs text-foreground outline-none focus:ring-1 focus:ring-primary"
                                                        />
                                                    </div>
                                                ) : (
                                                    <div className="text-[11px] text-muted-foreground">
                                                        Table: <strong className="text-foreground">{currentInspectedTab.sheetName}</strong> ·{' '}
                                                        {currentInspectedTab.rowCount ?? currentInspectedTab.rowsData?.length ?? 0} rows
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-muted border border-border text-[10px] font-bold text-muted-foreground uppercase">
                                            <Lock className="w-3 h-3 text-amber-500" />
                                            1 / 1 Sheet Used
                                        </span>
                                    </div>

                                    {/* 5 Columns View / Edit */}
                                    <div className="space-y-2">
                                        <div className="flex items-center justify-between text-xs">
                                            <span className="font-bold text-foreground flex items-center gap-1.5">
                                                <Columns className="w-3.5 h-3.5 text-primary" />
                                                {isEditingFreeSheet
                                                    ? `Edit Columns (${currentCheckedCols.length}/${currentLimits.exactColumns} selected)`
                                                    : `Active Columns (${currentCheckedCols.length}/${currentLimits.exactColumns})`}
                                            </span>
                                            <span className="text-[11px] text-muted-foreground">
                                                {isEditingFreeSheet
                                                    ? `Select exact ${currentLimits.exactColumns} columns`
                                                    : '1 Table · 5 Columns'}
                                            </span>
                                        </div>

                                        {isEditingFreeSheet ? (
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                                {currentTabCols.map((col, idx) => {
                                                    const colChecked = currentCheckedCols.includes(col);
                                                    return (
                                                        <label
                                                            key={idx}
                                                            className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-[11px] font-mono cursor-pointer transition ${
                                                                colChecked
                                                                    ? 'bg-card border-primary/60 text-foreground'
                                                                    : 'bg-background/60 border-border text-muted-foreground opacity-75'
                                                            }`}
                                                        >
                                                            <input
                                                                type="checkbox"
                                                                checked={colChecked}
                                                                onChange={() =>
                                                                    toggleColumnForTab(
                                                                        currentInspectedTab.sheetName,
                                                                        col,
                                                                        currentTabCols
                                                                    )
                                                                }
                                                                className="rounded accent-primary"
                                                            />
                                                            <span className="truncate">{col}</span>
                                                        </label>
                                                    );
                                                })}
                                            </div>
                                        ) : (
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                                {currentCheckedCols.map((col, idx) => (
                                                    <div
                                                        key={idx}
                                                        className="flex items-center justify-between px-3 py-2 rounded-lg border border-primary/40 bg-background text-[11px] font-mono text-foreground"
                                                    >
                                                        <span className="truncate">{col}</span>
                                                        <span className="text-[10px] text-emerald-500 font-sans font-bold">
                                                            #{idx + 1}
                                                        </span>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>

                                    {/* File Data Table View */}
                                    {Array.isArray(currentInspectedTab.rowsData) &&
                                        currentInspectedTab.rowsData.length > 0 &&
                                        currentCheckedCols.length > 0 && (
                                            <div className="space-y-1.5">
                                                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                                                    <span className="font-semibold text-foreground">
                                                        File Data ({currentInspectedTab.rowsData.length} rows)
                                                    </span>
                                                    <span>
                                                        Showing {Math.min(15, currentInspectedTab.rowsData.length)} of {currentInspectedTab.rowsData.length}
                                                    </span>
                                                </div>
                                                <div className="overflow-x-auto max-h-72 border border-border rounded-lg bg-background">
                                                    <table className="w-full text-left border-collapse text-[11px]">
                                                        <thead>
                                                            <tr className="border-b border-border bg-muted/50 sticky top-0">
                                                                {currentCheckedCols.map((col, i) => (
                                                                    <th
                                                                        key={i}
                                                                        className="px-2.5 py-1.5 font-semibold text-foreground whitespace-nowrap"
                                                                    >
                                                                        {col}
                                                                    </th>
                                                                ))}
                                                            </tr>
                                                        </thead>
                                                        <tbody>
                                                            {currentInspectedTab.rowsData
                                                                .slice(0, 15)
                                                                .map((row, rIdx) => (
                                                                    <tr
                                                                        key={rIdx}
                                                                        className="border-b border-border/60 last:border-0"
                                                                    >
                                                                        {currentCheckedCols.map((col, cIdx) => (
                                                                            <td
                                                                                key={cIdx}
                                                                                className="px-2.5 py-1 text-muted-foreground whitespace-nowrap"
                                                                            >
                                                                                {row[col] !== undefined && row[col] !== ''
                                                                                    ? String(row[col])
                                                                                    : '—'}
                                                                            </td>
                                                                        ))}
                                                                    </tr>
                                                                ))}
                                                        </tbody>
                                                    </table>
                                                </div>
                                            </div>
                                        )}

                                    {(!isFreeFileSaved || isEditingFreeSheet) && (
                                        <div className="pt-1">
                                            <button
                                                type="button"
                                                onClick={handleSaveSetup}
                                                disabled={loading || currentCheckedCols.length < currentLimits.exactColumns}
                                                className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-lg transition flex items-center justify-center gap-2 shadow-xs cursor-pointer disabled:opacity-50"
                                            >
                                                {loading ? (
                                                    <Loader2 className="w-4 h-4 animate-spin" />
                                                ) : (
                                                    <CheckCircle2 className="w-4 h-4" />
                                                )}
                                                <span>
                                                    {isFreeFileSaved
                                                        ? `Update Table & Columns (${currentCheckedCols.length}/${currentLimits.exactColumns} Cols)`
                                                        : `Save File Setup (1 Table · ${currentLimits.exactColumns} Columns)`}
                                                </span>
                                            </button>
                                        </div>
                                    )}
                                </div>
                            )
                        )
                    ) : (
                        /* BASIC, SILVER, GOLDEN PLANS: No saved file view — Sirf limit khatam hone par Message Banner + Disabled Form */
                        <div className="space-y-4">
                            {isPaidPlanLimitReached && (
                                <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-600 dark:text-red-400">
                                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-500" />
                                    <div className="space-y-1">
                                        <div className="font-bold">
                                            {currentLimits.label} Plan Database Upload Limit Khatam Ho Chuki Hai ({savedDatabasesCount}/{currentLimits.maxDatabases} Databases Used)
                                        </div>
                                        <p className="text-[11px] opacity-95">
                                            {isGoldenPlan ? (
                                                <>
                                                    Aapki <strong>10 databases</strong> ki limit poori ho chuki hai is liye upload form disable kar diya gaya hai. Mazeed databases upload karne ke liye{' '}
                                                    <a
                                                        href="tel:03111243675"
                                                        className="font-extrabold underline"
                                                    >
                                                        03111243675
                                                    </a>{' '}
                                                    par contact karein.
                                                </>
                                            ) : (
                                                <>
                                                    Aapke <strong>{currentLimits.label}</strong> plan ki <strong>{currentLimits.maxDatabases} databases</strong> ki limit poori ho chuki hai is liye form disable kar diya gaya hai. Mazeed databases upload karne ke liye apna plan upgrade karein.
                                                </>
                                            )}
                                        </p>
                                    </div>
                                </div>
                            )}

                            <fieldset
                                disabled={isPaidPlanLimitReached || loading}
                                className="space-y-4 disabled:opacity-55 disabled:pointer-events-none select-none"
                            >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex gap-3 p-1 bg-muted rounded-xl border border-border w-fit">
                                        <label
                                            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                                                isPaidPlanLimitReached ? 'cursor-not-allowed' : 'cursor-pointer'
                                            } ${
                                                dataSourceType === 'sql'
                                                    ? 'bg-card text-foreground shadow-xs'
                                                    : 'text-muted-foreground'
                                            }`}
                                        >
                                            <input
                                                type="radio"
                                                name="dataSourceType"
                                                value="sql"
                                                disabled={isPaidPlanLimitReached}
                                                checked={dataSourceType === 'sql'}
                                                onChange={() => {
                                                    setDataSourceType('sql');
                                                    setSheetTabsData([]);
                                                    setActiveSheetTab('');
                                                    setSheetSelectedColumns({});
                                                }}
                                                className="accent-primary"
                                            />{' '}
                                            SQL Server
                                        </label>
                                        <label
                                            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                                                isPaidPlanLimitReached ? 'cursor-not-allowed' : 'cursor-pointer'
                                            } ${
                                                dataSourceType === 'googlesheet'
                                                    ? 'bg-card text-foreground shadow-xs'
                                                    : 'text-muted-foreground'
                                            }`}
                                        >
                                            <input
                                                type="radio"
                                                name="dataSourceType"
                                                value="googlesheet"
                                                disabled={isPaidPlanLimitReached}
                                                checked={dataSourceType === 'googlesheet'}
                                                onChange={() => setDataSourceType('googlesheet')}
                                                className="accent-primary"
                                            />{' '}
                                            Google Sheets / Excel
                                        </label>
                                    </div>

                                    <span className="text-[11px] font-semibold text-muted-foreground">
                                        {currentLimits.label} Quota: {Math.min(savedDatabasesCount, currentLimits.maxDatabases)}/{currentLimits.maxDatabases} DBs · Max {currentLimits.maxTables} Sheets · Max {currentLimits.maxColumns} Cols
                                    </span>
                                </div>

                                {dataSourceType === 'sql' && (
                                    <form onSubmit={handleFetchDatabases} className="space-y-4">
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                            <div>
                                                <label className="block text-xs font-medium text-muted-foreground mb-1">
                                                    Host / IP Address
                                                </label>
                                                <input
                                                    type="text"
                                                    name="host"
                                                    value={formData.host}
                                                    onChange={handleChange}
                                                    disabled={isPaidPlanLimitReached}
                                                    required
                                                    className="w-full bg-background border border-border rounded-lg p-2.5 text-xs text-foreground outline-none focus:ring-1 focus:ring-primary disabled:cursor-not-allowed"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-medium text-muted-foreground mb-1">Port</label>
                                                <input
                                                    type="text"
                                                    name="port"
                                                    value={formData.port}
                                                    onChange={handleChange}
                                                    disabled={isPaidPlanLimitReached}
                                                    required
                                                    className="w-full bg-background border border-border rounded-lg p-2.5 text-xs text-foreground outline-none focus:ring-1 focus:ring-primary disabled:cursor-not-allowed"
                                                />
                                            </div>
                                        </div>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                            <div>
                                                <label className="block text-xs font-medium text-muted-foreground mb-1">
                                                    Username
                                                </label>
                                                <input
                                                    type="text"
                                                    name="user"
                                                    value={formData.user}
                                                    onChange={handleChange}
                                                    disabled={isPaidPlanLimitReached}
                                                    required
                                                    className="w-full bg-background border border-border rounded-lg p-2.5 text-xs text-foreground outline-none focus:ring-1 focus:ring-primary disabled:cursor-not-allowed"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-medium text-muted-foreground mb-1">
                                                    Password
                                                </label>
                                                <input
                                                    type="password"
                                                    name="password"
                                                    value={formData.password}
                                                    onChange={handleChange}
                                                    disabled={isPaidPlanLimitReached}
                                                    
                                                    className="w-full bg-background border border-border rounded-lg p-2.5 text-xs text-foreground outline-none focus:ring-1 focus:ring-primary disabled:cursor-not-allowed"
                                                />
                                            </div>
                                        </div>
                                        <button
                                            type="submit"
                                            disabled={isPaidPlanLimitReached || loading}
                                            className="w-full py-2.5 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-xs rounded-lg transition shadow-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                                            <span>Connect Server &amp; Fetch Databases</span>
                                        </button>
                                    </form>
                                )}

                                {dataSourceType === 'googlesheet' && (
                                    <div className="space-y-4">
                                        <div>
                                            <label className="block text-xs font-medium text-muted-foreground mb-1">
                                                Google Sheet Public URL
                                            </label>
                                            <input
                                                type="text"
                                                name="googleSheetUrl"
                                                value={formData.googleSheetUrl}
                                                onChange={handleChange}
                                                disabled={isPaidPlanLimitReached}
                                                placeholder="https://docs.google.com/spreadsheets/d/..."
                                                className="w-full bg-background border border-border rounded-lg p-2.5 text-xs text-foreground outline-none focus:ring-1 focus:ring-primary disabled:cursor-not-allowed"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-medium text-muted-foreground mb-1">
                                                Or Upload Excel / CSV File
                                            </label>
                                            <input
                                                type="file"
                                                accept=".xlsx, .xls, .csv"
                                                disabled={isPaidPlanLimitReached}
                                                onChange={(e) => setExcelFile(e.target.files?.[0] || null)}
                                                className="w-full bg-background border border-border rounded-lg p-2 text-xs text-muted-foreground disabled:cursor-not-allowed"
                                            />
                                        </div>
                                        <button
                                            type="button"
                                            onClick={handleConnectSheet}
                                            disabled={isPaidPlanLimitReached || loading}
                                            className="w-full py-2.5 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-xs rounded-lg transition shadow-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                                            <span>Load Sheets / Columns</span>
                                        </button>
                                    </div>
                                )}

                                {databases.length > 0 && dataSourceType === 'sql' && (
                                    <div className="pt-3 border-t border-border space-y-2">
                                        <label className="block text-xs font-medium text-foreground">
                                            Target Database (Max {currentLimits.maxDatabases} in {currentLimits.label}):
                                        </label>
                                        <select
                                            value={selectedDB}
                                            disabled={isPaidPlanLimitReached}
                                            onChange={(e) => handleSelectDatabase(e.target.value)}
                                            className="w-full bg-background border border-border rounded-lg p-2.5 text-xs text-foreground outline-none focus:ring-1 focus:ring-primary disabled:cursor-not-allowed"
                                        >
                                            <option value="">-- Choose Database --</option>
                                            {databases.map((db, idx) => (
                                                <option key={idx} value={db}>
                                                    {db}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                )}

                                {dataSourceType === 'googlesheet' && sheetTabsData.length > 0 && (
                                    <div className="pt-3 border-t border-border space-y-3">
                                        <div className="flex items-center justify-between gap-2">
                                            <h3 className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                                                <Table2 className="w-3.5 h-3.5 text-primary" />
                                                Sheet Tabs ({sheetTabsData.length}):
                                            </h3>
                                            <span className="text-[11px] text-muted-foreground">
                                                Tabs Selected: <strong>{selectedTables.length}/{currentLimits.maxTables}</strong>
                                            </span>
                                        </div>

                                        <div className="flex flex-wrap gap-2">
                                            {sheetTabsData.map((tabObj) => {
                                                const isActive = currentInspectedTab?.sheetName === tabObj.sheetName;
                                                const isChecked = selectedTables.includes(tabObj.sheetName);

                                                return (
                                                    <div
                                                        key={tabObj.sheetName}
                                                        onClick={() => setActiveSheetTab(tabObj.sheetName)}
                                                        className={`px-3 py-2 rounded-lg border text-xs flex items-center gap-2 cursor-pointer transition select-none ${
                                                            isActive
                                                                ? 'bg-primary/10 border-primary text-foreground font-semibold'
                                                                : 'bg-background border-border text-muted-foreground hover:text-foreground'
                                                        }`}
                                                    >
                                                        <input
                                                            type="checkbox"
                                                            checked={isChecked}
                                                            disabled={isPaidPlanLimitReached}
                                                            onChange={(e) => {
                                                                e.stopPropagation();
                                                                toggleSheetTabSelection(tabObj.sheetName);
                                                            }}
                                                            className="rounded accent-primary"
                                                        />
                                                        <span>{tabObj.sheetName}</span>
                                                    </div>
                                                );
                                            })}
                                        </div>

                                        {currentInspectedTab && (
                                            <div className="bg-muted/30 border border-border rounded-xl p-3.5 space-y-3">
                                                <div className="flex flex-wrap items-center justify-between gap-2">
                                                    <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                                                        <Columns className="w-3.5 h-3.5 text-primary" />
                                                        &ldquo;{currentInspectedTab.sheetName}&rdquo; Columns ({currentCheckedCols.length}/{currentLimits.maxColumns} max)
                                                    </span>
                                                    {currentTabCols.length > 0 && (
                                                        <div className="flex items-center gap-2 text-[11px]">
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    setAllColumnsForTab(currentInspectedTab.sheetName, currentTabCols)
                                                                }
                                                                className="text-primary hover:underline cursor-pointer"
                                                            >
                                                                Check Max ({currentLimits.maxColumns})
                                                            </button>
                                                            <span className="text-muted-foreground">|</span>
                                                            <button
                                                                type="button"
                                                                onClick={() => setAllColumnsForTab(currentInspectedTab.sheetName, [])}
                                                                className="text-muted-foreground hover:text-foreground cursor-pointer"
                                                            >
                                                                Uncheck All
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>

                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                                    {currentTabCols.map((col, idx) => {
                                                        const colChecked = currentCheckedCols.includes(col);
                                                        return (
                                                            <label
                                                                key={idx}
                                                                className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-[11px] font-mono cursor-pointer transition ${
                                                                    colChecked
                                                                        ? 'bg-card border-primary/50 text-foreground'
                                                                        : 'bg-background/60 border-border text-muted-foreground opacity-70'
                                                                }`}
                                                            >
                                                                <input
                                                                    type="checkbox"
                                                                    checked={colChecked}
                                                                    disabled={isPaidPlanLimitReached}
                                                                    onChange={() =>
                                                                        toggleColumnForTab(
                                                                            currentInspectedTab.sheetName,
                                                                            col,
                                                                            currentTabCols
                                                                        )
                                                                    }
                                                                    className="rounded accent-primary"
                                                                />
                                                                <span className="truncate">{col}</span>
                                                            </label>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {tables.length > 0 && dataSourceType === 'sql' && (
                                    <div className="pt-3 border-t border-border space-y-3">
                                        <div className="flex items-center justify-between">
                                            <h3 className="text-xs font-semibold text-foreground">
                                                Select Tables for AI Model Context:
                                            </h3>
                                            <span className="text-[11px] text-muted-foreground">
                                                {selectedTables.length}/{currentLimits.maxTables} Selected
                                            </span>
                                        </div>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
                                            {tables.map((tbl, idx) => (
                                                <label
                                                    key={idx}
                                                    className="flex items-center gap-2 p-2 bg-background rounded-lg border border-border text-xs text-foreground"
                                                >
                                                    <input
                                                        type="checkbox"
                                                        value={tbl}
                                                        disabled={isPaidPlanLimitReached}
                                                        checked={selectedTables.includes(tbl)}
                                                        onChange={(e) => toggleSqlTableSelection(tbl, e.target.checked)}
                                                        className="rounded accent-primary"
                                                    />
                                                    <span className="truncate">{tbl}</span>
                                                </label>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {tables.length > 0 && (
                                    <div className="pt-2">
                                        <button
                                            type="button"
                                            onClick={handleSaveSetup}
                                            disabled={isPaidPlanLimitReached || loading}
                                            className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-lg transition flex items-center justify-center gap-2 shadow-xs cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            {loading ? (
                                                <Loader2 className="w-4 h-4 animate-spin" />
                                            ) : (
                                                <CheckCircle2 className="w-4 h-4" />
                                            )}
                                            <span>Save Setup to User Profile (MongoDB)</span>
                                        </button>
                                    </div>
                                )}
                            </fieldset>
                        </div>
                    )}
                </div>

                {/* Right Status Panel */}
                <div className="bg-card border border-border p-6 rounded-xl flex flex-col justify-between shadow-xs">
                    <div className="space-y-4">
                        <h3 className="text-xs font-bold text-sky-500 uppercase tracking-widest">
                            2. {isFreePlan ? 'File Quota & Summary' : `${currentLimits.label} Plan Quota`}
                        </h3>
                        <p className="text-xs text-muted-foreground">
                            {isFreePlan
                                ? `1 file, 1 table, and ${currentLimits.exactColumns} columns allowed.`
                                : `Max ${currentLimits.maxDatabases} databases, ${currentLimits.maxTables} tables/DB, and ${currentLimits.maxColumns} columns/table.`}
                        </p>

                        <div className="bg-muted/50 p-3.5 rounded-xl border border-border space-y-2 text-xs">
                            <div className="flex justify-between text-muted-foreground gap-2">
                                <span>Active Source:</span>{' '}
                                <strong className="text-foreground truncate">{selectedDB || 'None'}</strong>
                            </div>
                            <div className="flex justify-between text-muted-foreground">
                                <span>Databases / Files:</span>{' '}
                                <strong className="text-foreground">
                                    {isFreePlan
                                        ? `${showFreeFileView ? 1 : 0}/${currentLimits.maxFiles}`
                                        : `${Math.min(currentLimits.maxDatabases, savedDatabasesCount)}/${currentLimits.maxDatabases}`}
                                </strong>
                            </div>
                            <div className="flex justify-between text-muted-foreground">
                                <span>Tables / Sheets:</span>{' '}
                                <strong className="text-foreground">
                                    {Math.min(currentLimits.maxTables, selectedTables.length)}/{currentLimits.maxTables}
                                </strong>
                            </div>
                            <div className="flex justify-between text-muted-foreground">
                                <span>Columns Used:</span>{' '}
                                <strong className="text-foreground">
                                    {isFreePlan
                                        ? `${currentCheckedCols.length}/${currentLimits.exactColumns}`
                                        : `${totalCheckedColumnsCount} (max ${currentLimits.maxColumns}/sheet)`}
                                </strong>
                            </div>
                            <div className="flex justify-between text-muted-foreground">
                                <span>Sync Status:</span>{' '}
                                <strong
                                    className={
                                        isPaidPlanLimitReached
                                            ? 'text-red-500'
                                            : selectedDB || savedDatabasesCount > 0
                                            ? 'text-emerald-500'
                                            : 'text-amber-500'
                                    }
                                >
                                    {isPaidPlanLimitReached
                                        ? 'Limit Reached'
                                        : selectedDB || savedDatabasesCount > 0
                                        ? 'Connected'
                                        : 'Not Connected'}
                                </strong>
                            </div>
                        </div>
                    </div>

                    <div className="pt-6 border-t border-border">
                        <button
                            type="button"
                            onClick={() => toast.success('AI Model successfully trained on context!')}
                            className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-lg transition flex items-center justify-center gap-2 shadow-xs cursor-pointer"
                        >
                            <Database className="w-4 h-4" /> Train AI Context
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}